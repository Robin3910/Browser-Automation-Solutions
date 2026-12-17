/**
 * 从本地审计库 + 运行摘要组装上报包。
 * - 配置快照白名单化：只包含业务字段，绝不带出 ai.apiKey 等敏感信息。
 * - 动作计数由明细重算，与后台规则一致。
 */
import type { RunSummary } from '../types';
import {
  emptyActionCounts,
  REPORT_SCHEMA_VERSION,
  type ReportActionEvent,
  type ReportClientType,
  type ReportRunStatus,
  type RunReport,
} from './schema';

/** 允许出网的配置字段（白名单）。 */
const CONFIG_WHITELIST = [
  'stage',
  'interestTopics',
  'excludeKeywords',
  'maxCardsPerSession',
  'scrollPauseMs',
  'actionPauseMs',
  'maxConsecutiveFailures',
  'skipOnFailure',
  'enableExcludeFilter',
  'blockedPostTypes',
  'blockingRiskFlags',
  'favoriteFolder',
  'maxEmptyScrolls',
] as const;

const ACTION_WHITELIST = ['like', 'favorite', 'follow'] as const;

function pick<T extends object>(source: T, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const value = (source as Record<string, unknown>)[key];
    if (value !== undefined) out[key] = value;
  }
  return out;
}

/** 把完整配置裁剪成可上报的快照。 */
export function channelSnapshot(config: Record<string, unknown>): Record<string, unknown> {
  const snapshot: Record<string, unknown> = pick(config, CONFIG_WHITELIST);
  const actions = config.actions as Record<string, Record<string, unknown>> | undefined;
  if (actions) {
    const safeActions: Record<string, unknown> = {};
    for (const action of ACTION_WHITELIST) {
      if (actions[action]) safeActions[action] = pick(actions[action], ['enabled', 'dailyLimit', 'cooldownMs']);
    }
    if (actions.comment) safeActions.comment = pick(actions.comment, ['dailyLimit']);
    snapshot.actions = safeActions;
  }
  const thresholds = config.thresholds as Record<string, unknown> | undefined;
  if (thresholds) snapshot.thresholds = pick(thresholds, ['like', 'favorite', 'follow', 'draftComment']);
  return snapshot;
}

export interface ActionRowSource {
  listActionsByRun(runId: string, limit?: number): Array<Record<string, unknown>>;
}

export interface BuildReportOptions {
  /** 审计库；为 null 时不上报动作明细 */
  store?: ActionRowSource | null;
  /** 直接给入的明细行（扩展版从 IndexedDB 异步读取后传入），优先于 store */
  actionRows?: Array<Record<string, unknown>> | null;
  summary: RunSummary;
  status: ReportRunStatus;
  accountId: string;
  accountLabel?: string | null;
  deviceName?: string | null;
  config: Record<string, unknown>;
  client?: { type: ReportClientType; version: string };
  timezone?: string;
  /** 明细条数上限，防止超大运行撑爆请求体 */
  maxActions?: number;
}

export function buildReport(options: BuildReportOptions): RunReport {
  const { summary, config } = options;
  const actions = options.actionRows
    ?? (options.store ? options.store.listActionsByRun(summary.runId, options.maxActions ?? 5000) : []);

  const actionCounts = emptyActionCounts();
  const events: ReportActionEvent[] = [];
  for (const row of actions) {
    const action = String(row.action ?? '');
    const outcome = String(row.outcome ?? '');
    // 兼容两种行结构：Node 审计库（snake_case）与扩展 IndexedDB（camelCase）
    const postHash = String(row.text_hash ?? row.textHash ?? row.postHash ?? '').trim();
    const createdAt = String(row.created_at ?? row.createdAt ?? '').trim();
    // 跳过缺字段的坏行，避免整包被后台 422 拒绝
    if (!postHash || postHash === 'undefined' || !createdAt || createdAt === 'undefined') continue;
    if (action === 'comment') {
      if (outcome === 'confirmed' || outcome === 'already') actionCounts.comment.published += 1;
    } else if (action in actionCounts) {
      const bucket = actionCounts[action as 'like' | 'favorite' | 'follow'];
      if (outcome in bucket) bucket[outcome as keyof typeof bucket] += 1;
    }
    const failureReason = row.failure_reason ?? row.failureReason;
    events.push({
      postHash,
      action,
      outcome,
      createdAt,
      failureReason: failureReason == null ? null : String(failureReason),
    });
  }

  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    runId: summary.runId,
    client: options.client ?? { type: 'node', version: '0.1.0' },
    account: { platform: 'xhs', accountId: options.accountId, label: options.accountLabel ?? null },
    device: { name: options.deviceName ?? null },
    stage: Number(config.stage ?? 3),
    status: options.status,
    startedAt: summary.startedAt,
    finishedAt: summary.finishedAt ?? null,
    timezone: options.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
    summary: {
      cardsScanned: summary.cardsScanned,
      cardsSkippedDuplicate: summary.cardsSkippedDuplicate,
      cardsSkippedExcluded: summary.cardsSkippedExcluded,
      decisionsMade: summary.decisionsMade,
      actionsConfirmed: summary.actionsConfirmed,
      actionsUnknown: summary.actionsUnknown,
      actionsFailed: summary.actionsFailed,
      draftsCreated: summary.draftsCreated,
    },
    actionCounts,
    actions: events,
    configSnapshot: channelSnapshot(config),
  };
}
