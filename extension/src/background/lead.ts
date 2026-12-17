/**
 * 线索挖掘任务的状态机（background service worker 内运行）。
 *
 * 流程：帖子评论区 → 采集评论者 → 打开主页 → 采集画像 → 本地预筛
 *      → AI 判定 + 本地评分 → 目标客户：关注 / 点赞主页帖子 → 返回评论区。
 *
 * MV3 约束：每步只做一个原子动作，状态全部存 storage.session，alarm 兜底恢复。
 * 与信息流互动任务完全独立（独立 state key、独立 alarm、独立统计）。
 */
import type { AppConfig } from '../../../src/config-schema';
import type { AppEvent, RunState } from '../../../src/types';
import type { Commenter, LeadRecord, LeadRunSummary, ProfileSnapshot } from '../../../src/lead/types';
import { LeadAIClient, LeadAIError } from '../../../src/lead/ai';
import { prefilterProfile, scoreLead } from '../../../src/lead/policy';
import type { LeadReport, LeadInteractionRow } from '../../../src/lead/report';
import { getConfig } from '../shared/storage';
import { nowIso } from '../shared/utils-browser';
import { LeadStore } from '../shared/lead-store';
import { flushLeadOutbox, submitLeadReport } from '../shared/lead-reporter';
import { notifyTask } from '../shared/notifier';
import type { ReportingConfig } from '../shared/reporter';
import type { ExtMessage } from '../shared/messages';

const STATE_KEY = 'leadState';
export const LEAD_ALARM = 'xhs-lead-step';

type Phase = 'scan' | 'open_profile' | 'evaluate' | 'follow' | 'like' | 'back';

interface CurrentLead {
  commenter: Commenter;
  profile?: ProfileSnapshot;
  lead?: LeadRecord;
  likeIndex: number;
  needFollow: boolean;
  needLikes: number;
}

interface LeadState {
  runId: string;
  state: RunState;
  reason?: string;
  startedAt: string;
  summary: LeadRunSummary;
  phase: Phase;
  /** 本轮已见过的评论者 id（避免重复入队） */
  seenIds: string[];
  queue: Commenter[];
  current?: CurrentLead;
  emptyCommentScrolls: number;
  /** 导航后等待页面加载的时间戳 */
  resumeAt?: number;
  events: AppEvent[];
}

const store = new LeadStore();
let stepping = false;

function log(state: LeadState, level: AppEvent['level'], type: string, message: string, data?: Record<string, unknown>): void {
  state.events = [...state.events, { at: nowIso(), level, type, message, data }].slice(-150);
}

/** 线索任务统计摘要（推送用） */
function leadSummaryForNotify(state: LeadState): Record<string, number> {
  const s = state.summary;
  return { 评论: s.commentsScanned, 主页: s.profilesOpened, 目标: s.targets, 观察: s.maybe, 淘汰: s.rejected, 关注: s.followed, 点赞: s.liked };
}

/** 推送线索任务状态变化；失败只记日志，不影响任务 */
async function pushNotifyLead(state: LeadState, status: 'finished' | 'stopped' | 'paused' | 'error', reason?: string): Promise<void> {
  try {
    const config = await getConfig();
    const result = await notifyTask(config, {
      runId: state.runId, taskLabel: '线索挖掘任务', status, reason,
      stats: leadSummaryForNotify(state), accountLabel: config.reporting.accountLabel || undefined,
    });
    if (result.ok) log(state, 'info', 'notify', '企业微信推送成功');
    else if (!result.skipped) log(state, 'warn', 'notify', `企业微信推送失败：${result.error}`);
  } catch (err) {
    log(state, 'warn', 'notify', `企业微信推送出错：${(err as Error).message}`);
  }
}

/** 设为暂停并推送（线索任务的"卡住"路径统一走这里） */
async function pauseWithNotify(state: LeadState, reason: string): Promise<void> {
  state.state = 'paused';
  state.reason = reason;
  await pushNotifyLead(state, 'paused', reason);
}

function emptyLeadState(): LeadState {
  const now = nowIso();
  return {
    runId: `lead-${Date.now()}`,
    state: 'idle',
    startedAt: now,
    summary: {
      runId: '', commentsScanned: 0, profilesOpened: 0,
      targets: 0, maybe: 0, rejected: 0, followed: 0, liked: 0, startedAt: now,
    },
    phase: 'scan',
    seenIds: [],
    queue: [],
    emptyCommentScrolls: 0,
    events: [],
  };
}

export async function getLeadState(): Promise<LeadState | null> {
  const result = await chrome.storage.session.get(STATE_KEY);
  const state = result[STATE_KEY] as LeadState | undefined;
  if (!state) return null;
  // 旧状态可能缺字段
  return { ...emptyLeadState(), ...state, summary: { ...emptyLeadState().summary, ...state.summary } };
}

async function saveLeadState(state: LeadState): Promise<void> {
  await chrome.storage.session.set({ [STATE_KEY]: { ...state, events: state.events.slice(-150) } });
}

/** 用户可能已停止/暂停：保存前确认状态仍是 running */
async function saveStepState(state: LeadState): Promise<boolean> {
  const current = await getLeadState().catch(() => null);
  if (!current || current.state !== 'running') return false;
  await saveLeadState(state);
  return true;
}

// ---------------- 与页面通信 ----------------

async function leadTab(): Promise<chrome.tabs.Tab | null> {
  const tabs = await chrome.tabs.query({ url: 'https://www.xiaohongshu.com/*' });
  return tabs.find((t) => t.active) ?? tabs[0] ?? null;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`页面响应超时（${Math.round(ms / 1000)}s）`)), ms)),
  ]);
}

async function sendToTab<T = unknown>(tabId: number, msg: ExtMessage, timeoutMs = 8000): Promise<T> {
  return withTimeout(chrome.tabs.sendMessage(tabId, msg) as Promise<T>, timeoutMs);
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function reportingConfig(config: AppConfig): ReportingConfig | null {
  const { reporting } = config;
  if (!reporting.endpoint || !reporting.token) return null;
  return {
    endpoint: reporting.endpoint,
    token: reporting.token,
    accountId: reporting.accountId,
    accountLabel: reporting.accountLabel,
    deviceName: reporting.deviceName,
    timeoutMs: reporting.timeoutMs,
  };
}

function buildAIClient(config: AppConfig): LeadAIClient | null {
  if (!config.ai.apiKey) return null;
  return new LeadAIClient({
    baseUrl: config.ai.baseUrl,
    model: config.ai.model,
    apiKey: config.ai.apiKey,
    timeoutMs: config.ai.timeoutMs,
    maxRetries: config.ai.maxRetries,
    extraBody: config.ai.extraBody,
    sendTemperature: config.ai.sendTemperature,
  });
}

function leadKey(accountId: string, platformUserId: string): string {
  return `${accountId}:${platformUserId}`;
}

// ---------------- 结束与上报 ----------------

async function finishLeadRun(state: LeadState, status: 'finished' | 'stopped' | 'error', reason?: string): Promise<void> {
  state.state = status === 'finished' ? 'finished' : status === 'stopped' ? 'stopped' : 'error';
  state.reason = reason;
  state.summary.finishedAt = nowIso();
  log(state, 'info', 'run', `任务结束（${state.state}）：目标 ${state.summary.targets} · 观察 ${state.summary.maybe} · 淘汰 ${state.summary.rejected} · 已关注 ${state.summary.followed} · 已点赞 ${state.summary.liked}`);
  await saveLeadState(state);
  await reportLeadRun(state, await getConfig());
  await pushNotifyLead(state, status, reason);
}

async function reportLeadRun(state: LeadState, config: AppConfig): Promise<void> {
  const rc = reportingConfig(config);
  if (!rc) return;
  try {
    const leads = (await store.list(2000)).filter((l) => l.status !== 'rejected' || config.leadMining.saveRejected);
    const actionRows = await store.actionsByRun(state.runId);
    const interactions: LeadInteractionRow[] = actionRows.map((r) => ({
      leadKey: r.leadKey, platformUserId: r.leadKey.split(':').slice(1).join(':'),
      action: r.action, outcome: r.outcome, targetHash: r.targetHash, createdAt: r.createdAt,
    }));
    const report: LeadReport = {
      schemaVersion: 1,
      runId: state.runId,
      client: { type: 'extension', version: chrome.runtime.getManifest?.().version ?? '0.1.0' },
      account: { platform: 'xhs', accountId: rc.accountId, label: rc.accountLabel || null },
      device: { name: rc.deviceName || null },
      startedAt: state.startedAt,
      finishedAt: state.summary.finishedAt ?? nowIso(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
      summary: { ...state.summary, runId: state.runId },
      leads,
      interactions,
    };
    const result = await submitLeadReport(rc, report);
    if (result.ok) log(state, 'info', 'report', `线索已上报（${leads.length} 条，HTTP ${result.status ?? 200}）`);
    else log(state, 'warn', 'report', `线索上报失败：${result.error ?? '未知错误'}，已存入 outbox 稍后补报`);
    await saveLeadState(state);
  } catch (err) {
    log(state, 'error', 'report', `线索上报出错：${(err as Error).message}`);
    await saveLeadState(state);
  }
}

// ---------------- 动作配额 ----------------

async function quotaAllows(config: AppConfig, action: 'follow' | 'like'): Promise<boolean> {
  const limit = action === 'follow' ? config.actions.follow.dailyLimit : config.actions.like.dailyLimit;
  const cooldown = action === 'follow' ? config.actions.follow.cooldownMs : config.actions.like.cooldownMs;
  if (limit <= 0) return false;
  if ((await store.countToday(action)) >= limit) return false;
  const last = await store.lastAt(action);
  return !(last && Date.now() - last < cooldown);
}

async function recordAction(state: LeadState, lead: LeadRecord, action: 'follow' | 'like', outcome: string, targetHash: string): Promise<void> {
  await store.addAction({ leadKey: lead.key, runId: state.runId, action, outcome, targetHash, createdAt: nowIso() });
  if (outcome === 'confirmed' || outcome === 'already') {
    if (action === 'follow') { lead.followed = true; state.summary.followed += 1; }
    else { lead.likedCount += 1; state.summary.liked += 1; }
  }
  if (lead.followed) lead.status = 'followed';
  lead.updatedAt = nowIso();
  await store.upsert(lead);
}

// ---------------- 主步骤 ----------------

export async function leadStep(): Promise<void> {
  if (stepping) return;
  stepping = true;
  try {
    const state = await getLeadState();
    if (!state || state.state !== 'running') return;
    if (state.resumeAt && Date.now() < state.resumeAt) return;

    const config = await getConfig();
    const lm = config.leadMining;
    const tab = await leadTab();
    if (!tab?.id) {
      log(state, 'warn', 'tab', '请打开并停留在一个小红书标签页');
      await pauseWithNotify(state, '请打开并停留在一个小红书标签页');
      await saveStepState(state);
      return;
    }
    const tabId = tab.id;

    // 页面状态：验证码/登录失效 → 暂停
    const page = await sendToTab<{ state: string }>(tabId, { type: 'DETECT_STATE' }).catch(() => ({ state: 'unknown' }));
    if (page.state === 'captcha' || page.state === 'login') {
      const reason = page.state === 'captcha' ? '出现安全验证，请人工处理后恢复' : '登录失效，请手动登录后恢复';
      log(state, 'warn', 'pause', reason);
      await pauseWithNotify(state, reason);
      await saveStepState(state);
      return;
    }

    if (state.summary.targets >= lm.maxTargetsPerRun) return finishLeadRun(state, 'finished', '已达到目标客户数量');
    if (state.summary.profilesOpened >= lm.maxProfilesPerRun) return finishLeadRun(state, 'finished', '已达到主页访问上限');

    // 顺带补报
    const rc = reportingConfig(config);
    if (rc) void flushLeadOutbox(rc).catch(() => undefined);

    switch (state.phase) {
      case 'scan':
        await stepScan(state, config, tabId);
        break;
      case 'open_profile':
        await stepOpenProfile(state, config, tabId);
        break;
      case 'evaluate':
        await stepEvaluate(state, config, tabId);
        break;
      case 'follow':
        await stepFollow(state, config, tabId);
        break;
      case 'like':
        await stepLike(state, config, tabId);
        break;
      case 'back':
        await stepBack(state, config, tabId);
        break;
    }
  } catch (err) {
    const state = await getLeadState().catch(() => null);
    if (state && state.state === 'running') {
      await pauseWithNotify(state, `执行异常：${(err as Error).message}`);
      log(state, 'error', 'run', state.reason);
      await saveStepState(state).catch(() => undefined);
    }
    console.error('[leadStep] 未捕获异常', err);
  } finally {
    stepping = false;
    // 自调度下一步；alarm 作为休眠后的兜底
    const latest = await getLeadState().catch(() => null);
    const cfg = await getConfig().catch(() => null);
    if (latest?.state === 'running' && cfg) {
      setTimeout(() => { void leadStep(); }, Math.max(800, cfg.task.actionPauseMs));
    }
  }
}

async function stepScan(state: LeadState, config: AppConfig, tabId: number): Promise<void> {
  const lm = config.leadMining;

  // 1) 队列有评论者 → 处理下一个
  if (state.queue.length) {
    const commenter = state.queue.shift()!;
    state.current = { commenter, likeIndex: 0, needFollow: false, needLikes: 0 };
    state.phase = 'open_profile';
    log(state, 'info', 'lead', `打开主页：${commenter.nickname || commenter.platformUserId}`);
    await saveStepState(state);
    return;
  }

  // 2) 已达评论扫描上限 → 结束
  if (state.summary.commentsScanned >= lm.maxCommentsScan) {
    return finishLeadRun(state, 'finished', '已达到评论扫描上限');
  }

  // 3) 采集评论者
  const result = await sendToTab<{ commenters: Commenter[] }>(tabId, { type: 'LEAD_COLLECT_COMMENTERS' });
  let added = 0;
  for (const c of result.commenters ?? []) {
    if (state.seenIds.includes(c.platformUserId)) continue;
    state.seenIds.push(c.platformUserId);
    state.queue.push(c);
    added += 1;
  }
  state.summary.commentsScanned += added;
  if (added) {
    state.emptyCommentScrolls = 0;
    log(state, 'info', 'lead', `采集到 ${added} 个新评论者（累计 ${state.summary.commentsScanned}）`);
  } else {
    state.emptyCommentScrolls += 1;
    if (state.emptyCommentScrolls >= 3) {
      return finishLeadRun(state, 'finished', '评论区没有更多新评论者');
    }
    log(state, 'info', 'lead', `本屏无新评论者，滚动评论区（${state.emptyCommentScrolls}/3）`);
    await sendToTab(tabId, { type: 'LEAD_SCROLL_COMMENTS', pauseMs: lm.commentScrollPauseMs }, 15_000).catch(() => undefined);
  }
  await saveStepState(state);
}

async function stepOpenProfile(state: LeadState, config: AppConfig, tabId: number): Promise<void> {
  const current = state.current;
  if (!current) { state.phase = 'scan'; await saveStepState(state); return; }
  const result = await sendToTab<{ ok: boolean; reason?: string }>(tabId, { type: 'LEAD_OPEN_PROFILE', href: current.commenter.profileHref });
  if (!result.ok) {
    log(state, 'warn', 'lead', `打开主页失败：${result.reason ?? '未知原因'}，跳过`);
    state.current = undefined;
    state.phase = 'scan';
    await saveStepState(state);
    return;
  }
  state.summary.profilesOpened += 1;
  state.phase = 'evaluate';
  // 等待页面加载完成
  state.resumeAt = Date.now() + 2500;
  await saveStepState(state);
}

async function stepEvaluate(state: LeadState, config: AppConfig, tabId: number): Promise<void> {
  const current = state.current;
  if (!current) { state.phase = 'back'; await saveStepState(state); return; }
  const lm = config.leadMining;
  const accountId = config.reporting.accountId;

  // 去重：已处理过并互动过的线索不再重复
  const key = leadKey(accountId, current.commenter.platformUserId);
  const existing = await store.get(key);
  if (existing && (existing.followed || existing.status === 'qualified')) {
    log(state, 'info', 'lead', `跳过已互动线索：${existing.nickname}`);
    state.phase = 'back';
    await saveStepState(state);
    return;
  }

  const result = await sendToTab<{ profile: ProfileSnapshot | null }>(tabId, { type: 'LEAD_COLLECT_PROFILE', maxPosts: lm.profilePostsToAnalyze });
  const profile = result.profile;
  if (!profile) {
    log(state, 'warn', 'lead', '主页内容未加载完成，返回重试');
    state.phase = 'back';
    await saveStepState(state);
    return;
  }
  current.profile = profile;

  const baseRecord = (): LeadRecord => ({
    key,
    platformUserId: profile.platformUserId || current.commenter.platformUserId,
    nickname: profile.nickname || current.commenter.nickname,
    profileHref: profile.profileHref,
    avatarUrl: profile.avatarUrl,
    bio: profile.bio,
    ipLocation: profile.ipLocation,
    followers: profile.followers,
    following: profile.following,
    likesAndCollects: profile.likesAndCollects,
    customerType: 'unknown',
    isIb: false,
    ageBand: 'unknown',
    genderBand: profile.genderHint,
    score: 0,
    decision: 'reject',
    reasons: [],
    sourcePostHref: null,
    sourceCommentSnippet: current.commenter.commentSnippet,
    followed: false,
    likedCount: 0,
    status: 'new',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });

  // 1) 本地硬规则：IB/经纪关键词
  const pre = prefilterProfile(profile, lm.excludeKeywords);
  if (pre.reject) {
    state.summary.rejected += 1;
    log(state, 'info', 'lead', `淘汰「${profile.nickname}」：${pre.reason}`);
    if (lm.saveRejected) {
      const record = { ...baseRecord(), decision: 'reject' as const, status: 'rejected' as const, reasons: [pre.reason ?? '命中排除词'] };
      await store.upsert(record);
    }
    state.phase = 'back';
    await saveStepState(state);
    return;
  }

  // 2) AI 判定
  const ai = buildAIClient(config);
  if (!ai) {
    log(state, 'warn', 'ai', '请在 side panel 配置 API 密钥');
    await pauseWithNotify(state, '请在 side panel 配置 API 密钥');
    await saveStepState(state);
    return;
  }
  let decision;
  try {
    decision = await ai.judge(profile, current.commenter, lm.profilePostsToAnalyze);
  } catch (err) {
    const kind = err instanceof LeadAIError ? err.kind : 'network';
    log(state, 'error', 'ai', `AI 判定失败：${(err as Error).message}`);
    if (kind === 'rate_limit') await pauseWithNotify(state, 'AI 触发限速或日限额');
    await saveStepState(state);
    return;
  }

  // 3) 本地评分裁决
  const score = scoreLead(decision, {
    targetScore: lm.targetScore,
    maybeScore: lm.maybeScore,
    minAge: lm.minAge,
    excludeKeywords: lm.excludeKeywords,
  });
  const record: LeadRecord = {
    ...baseRecord(),
    customerType: decision.customer_type,
    isIb: decision.is_ib_or_broker,
    ageBand: decision.age_band,
    genderBand: decision.gender_band === 'unknown' ? profile.genderHint : decision.gender_band,
    score: score.score,
    decision: score.decision,
    reasons: score.reasons,
    status: score.decision === 'target' ? 'qualified' : score.decision === 'maybe' ? 'maybe' : 'rejected',
  };
  current.lead = record;

  if (score.decision === 'target') {
    state.summary.targets += 1;
    log(state, 'action', 'lead', `目标客户：${record.nickname}（${score.score} 分）${record.reasons.slice(0, 2).join('；')}`);
    await store.upsert(record);
    current.needFollow = lm.followTargets;
    current.needLikes = lm.likeTargets ? lm.likePostsPerTarget : 0;
    current.likeIndex = 0;
    state.phase = current.needFollow ? 'follow' : current.needLikes > 0 ? 'like' : 'back';
  } else if (score.decision === 'maybe') {
    state.summary.maybe += 1;
    log(state, 'info', 'lead', `观察线索：${record.nickname}（${score.score} 分），只入库不互动`);
    await store.upsert(record);
    state.phase = 'back';
  } else {
    state.summary.rejected += 1;
    log(state, 'info', 'lead', `淘汰：${record.nickname}（${score.score} 分）${record.reasons.slice(0, 1).join('')}`);
    if (lm.saveRejected) await store.upsert(record);
    state.phase = 'back';
  }
  await saveStepState(state);
}

async function stepFollow(state: LeadState, config: AppConfig, tabId: number): Promise<void> {
  const current = state.current;
  const lead = current?.lead;
  if (!current || !lead) { state.phase = 'back'; await saveStepState(state); return; }

  if (!config.actions.follow.enabled || !(await quotaAllows(config, 'follow'))) {
    log(state, 'info', 'lead', `关注跳过（开关关闭或达到日上限/冷却）：${lead.nickname}`);
    current.needFollow = false;
    state.phase = current.needLikes > 0 ? 'like' : 'back';
    await saveStepState(state);
    return;
  }

  const result = await sendToTab<{ outcome: string; failureReason?: string }>(tabId, { type: 'LEAD_FOLLOW', nickname: lead.nickname }, 20_000);
  await recordAction(state, lead, 'follow', result.outcome, `profile:${lead.platformUserId}`);
  current.needFollow = false;
  if (result.outcome === 'confirmed' || result.outcome === 'already') {
    log(state, 'action', 'lead', `已关注：${lead.nickname}`);
  } else {
    log(state, result.outcome === 'unknown' ? 'warn' : 'error', 'lead', `关注失败：${result.failureReason ?? result.outcome}`);
    if (result.outcome === 'unknown' && !config.task.skipOnFailure) {
      await pauseWithNotify(state, '关注结果不确定，请人工确认后恢复');
      await saveStepState(state);
      return;
    }
  }
  state.phase = current.needLikes > 0 ? 'like' : 'back';
  await saveStepState(state);
}

async function stepLike(state: LeadState, config: AppConfig, tabId: number): Promise<void> {
  const current = state.current;
  const lead = current?.lead;
  if (!current || !lead) { state.phase = 'back'; await saveStepState(state); return; }

  if (current.likeIndex >= current.needLikes) { state.phase = 'back'; await saveStepState(state); return; }

  if (!config.actions.like.enabled || !(await quotaAllows(config, 'like'))) {
    log(state, 'info', 'lead', `点赞跳过（开关关闭或达到日上限/冷却）：${lead.nickname}`);
    state.phase = 'back';
    await saveStepState(state);
    return;
  }

  const index = current.likeIndex;
  const result = await sendToTab<{ outcome: string; failureReason?: string }>(tabId, { type: 'LEAD_LIKE_POST', index }, 15_000);
  await recordAction(state, lead, 'like', result.outcome, `post:${lead.platformUserId}:${index}`);
  current.likeIndex += 1;
  if (result.outcome === 'confirmed' || result.outcome === 'already') {
    log(state, 'action', 'lead', `已点赞第 ${index + 1} 篇：${lead.nickname}`);
  } else {
    log(state, 'warn', 'lead', `点赞第 ${index + 1} 篇失败：${result.failureReason ?? result.outcome}`);
    if (result.outcome === 'unknown' && !config.task.skipOnFailure) {
      await pauseWithNotify(state, '点赞结果不确定，请人工确认后恢复');
      await saveStepState(state);
      return;
    }
  }
  state.phase = current.likeIndex >= current.needLikes ? 'back' : 'like';
  await saveStepState(state);
}

async function stepBack(state: LeadState, config: AppConfig, tabId: number): Promise<void> {
  await sendToTab(tabId, { type: 'LEAD_GO_BACK' }, 5000).catch(() => undefined);
  state.current = undefined;
  state.phase = 'scan';
  state.resumeAt = Date.now() + Math.max(1200, config.leadMining.commentScrollPauseMs);
  await saveStepState(state);
}

// ---------------- 消息处理 ----------------

export async function handleLeadMessage(
  msg: ExtMessage,
  sendResponse: (response: unknown) => void,
): Promise<boolean> {
  switch (msg.type) {
    case 'LEAD_START': {
      const config = await getConfig();
      if (!config.leadMining.enabled) {
        sendResponse({ ok: false, reason: '线索挖掘已在设置中关闭' });
        return true;
      }
      const tab = await leadTab();
      if (!tab?.id) {
        sendResponse({ ok: false, reason: '未找到小红书标签页，请先打开并登录' });
        return true;
      }
      const state = emptyLeadState();
      state.state = 'running';
      state.summary.runId = state.runId;
      log(state, 'info', 'run', `线索任务开始：目标上限 ${config.leadMining.maxTargetsPerRun} · 评论上限 ${config.leadMining.maxCommentsScan}`);
      await saveLeadState(state);
      await chrome.alarms.create(LEAD_ALARM, { periodInMinutes: 0.5 });
      await leadStep().catch(() => undefined);
      const latest = await getLeadState();
      sendResponse({ ok: true, state: latest?.state, reason: latest?.reason });
      return true;
    }
    case 'LEAD_PAUSE': {
      const state = await getLeadState();
      if (state && state.state === 'running') {
        state.state = 'paused'; state.reason = '用户暂停';
        log(state, 'info', 'run', '任务已暂停');
        await saveLeadState(state);
      }
      sendResponse({ ok: true });
      return true;
    }
    case 'LEAD_RESUME': {
      const state = await getLeadState();
      if (state && state.state === 'paused') {
        state.state = 'running'; state.reason = undefined;
        log(state, 'info', 'run', '任务已恢复');
        await saveLeadState(state);
        await leadStep().catch(() => undefined);
      }
      sendResponse({ ok: true });
      return true;
    }
    case 'LEAD_STOP': {
      const state = await getLeadState();
      if (state) {
        await finishLeadRun(state, 'stopped', '用户停止');
      }
      sendResponse({ ok: true });
      return true;
    }
    case 'LEAD_TICK': {
      await leadStep();
      sendResponse({ ok: true });
      return true;
    }
    case 'LEAD_GET_STATUS': {
      const state = await getLeadState();
      const tab = await leadTab();
      sendResponse({
        state: state?.state ?? 'idle',
        reason: state?.reason,
        summary: state?.summary ?? {},
        events: state?.events ?? [],
        tabActive: Boolean(tab?.active),
      });
      return true;
    }
    case 'LEAD_LIST': {
      sendResponse({ leads: await store.list(200) });
      return true;
    }
    case 'LEAD_EXPORT': {
      sendResponse({ json: await store.exportJson() });
      return true;
    }
    default:
      return false;
  }
}

// 供 alarm 监听使用
export function onLeadAlarm(alarm: chrome.alarms.Alarm): void {
  if (alarm.name === LEAD_ALARM) void leadStep();
}

// 保留 sleep 供将来扩展使用（避免未使用告警）
void sleep;
