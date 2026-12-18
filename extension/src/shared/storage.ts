/**
 * 扩展配置存储：chrome.storage.local（配置/密钥）+ storage.session（运行状态）。
 * 配置 schema 直接复用 src/config.ts 的 ConfigSchema，保持与 Playwright 版一致。
 */
import { ConfigSchema, configTemplate, type AppConfig } from '../../../src/config-schema';
import type { RunState, AppEvent, FeedCard, ActionType } from '../../../src/types';
import {
  DEFAULT_ACCOUNT_ID,
  DEFAULT_ACCOUNT_LABEL,
  REPORT_AGENT_TOKEN,
  REPORT_ENDPOINT,
} from './reporting-defaults';

const CONFIG_KEY = 'config';
const STATE_KEY = 'runtimeState';

export const EXT_DEFAULT_TOPICS = ['大黄', 'EA', '黄金', '外汇','MT5','MT4','沃什','鹰派','鸽派','美联储','FOMC','议息会议加息降息','外汇IB'];

const OLD_DEFAULT_TOPICS = ['AI 工具', '效率工具', '读书笔记'];

/** 企业微信机器人推送地址（可在侧边栏设置里修改或清空） */
export const EXT_DEFAULT_WECOM_WEBHOOK =
  'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=2dd34687-7c3d-4fa9-a7aa-99043df32328';

export async function getConfig(): Promise<AppConfig> {
  const result = await chrome.storage.local.get(CONFIG_KEY);
  if (!result[CONFIG_KEY]) {
    const defaults = ConfigSchema.parse(JSON.parse(configTemplate()));
    // 扩展版默认阶段 3（受控互动），与用户期望的开箱即用保持一致
    defaults.task.stage = 3;
    // 默认兴趣主题：大黄 / EA / 黄金 / 外汇
    defaults.task.interestTopics = [...EXT_DEFAULT_TOPICS];
    defaults.ai.baseUrl = 'https://api.deepseek.com';
    defaults.ai.model = 'deepseek-v4-flash';
    defaults.ai.apiKeyEnv = 'DEEPSEEK_API_KEY';
    defaults.ai.extraBody = { thinking: { type: 'disabled' } };
    // 默认填入企业微信推送地址，任务完成/暂停时直接可用
    defaults.notify.webhookUrl = EXT_DEFAULT_WECOM_WEBHOOK;
    // 上报地址与 token 写死，用户只需选择账号
    defaults.reporting.endpoint = REPORT_ENDPOINT;
    defaults.reporting.token = REPORT_AGENT_TOKEN;
    defaults.reporting.accountId = DEFAULT_ACCOUNT_ID;
    defaults.reporting.accountLabel = DEFAULT_ACCOUNT_LABEL;
    await chrome.storage.local.set({ [CONFIG_KEY]: defaults });
    return defaults;
  }
  const config = ConfigSchema.parse(result[CONFIG_KEY]);
  let migrated = false;
  // 迁移：上报地址 / token 为空时补齐写死的默认值（账号字段保留用户选择）
  if (!config.reporting.endpoint) {
    config.reporting.endpoint = REPORT_ENDPOINT;
    migrated = true;
  }
  if (!config.reporting.token) {
    config.reporting.token = REPORT_AGENT_TOKEN;
    migrated = true;
  }
  // 迁移：老配置没有推送地址时补上默认 webhook（用户清空过则保持为空）
  if (config.notify.webhookUrl === '' && result[CONFIG_KEY]?.notify?.webhookUrl === undefined) {
    config.notify.webhookUrl = EXT_DEFAULT_WECOM_WEBHOOK;
    migrated = true;
  }
  // 迁移：最大化曝光取向，清空所有内容过滤、降低置信度门槛（尊重用户自定义值）
  const curRisk = JSON.stringify(config.task.blockingRiskFlags);
  if (curRisk === JSON.stringify(['suspected_ad', 'sensitive', 'insufficient_info', 'duplicate']) ||
      curRisk === JSON.stringify(['suspected_ad', 'sensitive', 'duplicate'])) {
    config.task.blockingRiskFlags = [];
    migrated = true;
  }
  if (JSON.stringify(config.task.blockedPostTypes) === JSON.stringify(['ad', 'giveaway'])) {
    config.task.blockedPostTypes = [];
    migrated = true;
  }
  if (config.minConfidence === 0.6 || config.minConfidence === 0.4) {
    config.minConfidence = 0.2;
    migrated = true;
  }
  // 迁移：旧版 follow 阈值 0.85 降到当前默认 0.5；用户自定义的其他阈值保留
  if (config.thresholds.follow === 0.85) {
    config.thresholds.follow = 0.5;
    migrated = true;
  }
  // 迁移：阈值仍是旧版默认组合时整体换成新默认（0.5/0.7/0.5/0.5），用户自定义的值不覆盖
  const OLD_DEFAULT_THRESHOLDS = { like: 0.4, favorite: 0.5, follow: 0.3, draftComment: 0.4 };
  if (config.thresholds.like === OLD_DEFAULT_THRESHOLDS.like
    && config.thresholds.favorite === OLD_DEFAULT_THRESHOLDS.favorite
    && config.thresholds.follow === OLD_DEFAULT_THRESHOLDS.follow
    && config.thresholds.draftComment === OLD_DEFAULT_THRESHOLDS.draftComment) {
    config.thresholds = { like: 0.5, favorite: 0.7, follow: 0.5, draftComment: 0.5 };
    migrated = true;
  }
  // 迁移：把旧版默认主题（用户未改过）替换为新默认，但不覆盖用户自定义的主题
  if (JSON.stringify(config.task.interestTopics) === JSON.stringify(OLD_DEFAULT_TOPICS)) {
    config.task.interestTopics = [...EXT_DEFAULT_TOPICS];
    migrated = true;
  }
  if (migrated) await chrome.storage.local.set({ [CONFIG_KEY]: config });
  return config;
}

export async function saveConfig(config: AppConfig): Promise<void> {
  await chrome.storage.local.set({ [CONFIG_KEY]: config });
}

export interface PersistedState {
  runId: string;
  state: RunState;
  reason?: string;
  stage: number;
  startedAt: string;
  summary: Required<Record<
    'cardsScanned' | 'cardsSkippedDuplicate' | 'cardsSkippedExcluded' | 'decisionsMade' |
    'actionsConfirmed' | 'actionsUnknown' | 'actionsFailed' | 'draftsCreated' | 'commentsPublished' |
    'likeConfirmed' | 'favoriteConfirmed' | 'followConfirmed',
    number
  >>;
  /** 已处理的卡片哈希（用于恢复后去重） */
  processed: string[];
  /** 当前待处理卡片队列 */
  queue: Array<{ cardHash: string; noteHref: string | null }>;
  /** 卡片内容缓存（供队列处理后判定用） */
  cardsCache?: Record<string, FeedCard>;
  /** 待执行动作队列（同一帖子的动作会聚合成一次详情会话） */
  pendingActions?: Array<{
    action: ActionType; cardHash: string; title: string;
    authorName: string; authorHref: string | null; noteHref: string | null;
    noteId?: string | null;
    commentText?: string;
  }>;
  /** 当前详情会话：一次打开内执行该帖子的全部动作 */
  activeAction?: {
    action: ActionType; cardHash: string; title: string;
    authorName: string; authorHref: string | null; noteHref: string | null;
    noteId?: string | null;
    commentText?: string;
    actions?: Array<{ action: 'like' | 'favorite' | 'follow' | 'comment'; text?: string }>;
    /** 详情页动作是否已执行完（下一步返回信息流） */
    done?: boolean;
  };
  /** 已进入作者主页，等待关注的目标昵称 */
  pendingFollow?: { name: string; cardHash: string };
  /** 连续无新卡片的滚动次数 */
  emptyScrolls?: number;
  /** 本次运行是否已同步过服务器互动记录（跨任务去重） */
  dedupSynced?: boolean;
  /** 自动发布的评论数（可选统计字段） */
  commentsPublished?: number;
  /** 最近事件，供 side panel 拉取 */
  events: AppEvent[];
}

export function emptyState(stage: number): PersistedState {
  return {
    runId: `ext-${Date.now()}`,
    state: 'idle',
    stage,
    startedAt: new Date().toISOString(),
    summary: {
      cardsScanned: 0, cardsSkippedDuplicate: 0, cardsSkippedExcluded: 0,
      decisionsMade: 0,       actionsConfirmed: 0, actionsUnknown: 0, actionsFailed: 0,
      draftsCreated: 0, commentsPublished: 0,
      likeConfirmed: 0, favoriteConfirmed: 0, followConfirmed: 0,
    },
    processed: [],
    queue: [],
    events: [],
  };
}

/** 旧版持久化状态可能缺少新增的汇总字段，读取时补零，避免 panel 显示 undefined */
export function normalizeState(state: PersistedState): PersistedState {
  const base = emptyState(state.stage);
  return { ...base, ...state, summary: { ...base.summary, ...state.summary } };
}

export async function getState(): Promise<PersistedState | null> {
  const result = await chrome.storage.session.get(STATE_KEY);
  const state = result[STATE_KEY] as PersistedState | undefined;
  return state ? normalizeState(state) : null;
}

export async function saveState(state: PersistedState): Promise<void> {
  const events = state.events.slice(-150);
  await chrome.storage.session.set({ [STATE_KEY]: { ...state, events } });
}

export async function appendEvent(event: AppEvent): Promise<void> {
  const state = await getState();
  if (!state) return;
  state.events = [...state.events, event].slice(-150);
  await saveState(state);
}
