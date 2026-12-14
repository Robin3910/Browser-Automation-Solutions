/**
 * 扩展配置存储：chrome.storage.local（配置/密钥）+ storage.session（运行状态）。
 * 配置 schema 直接复用 src/config.ts 的 ConfigSchema，保持与 Playwright 版一致。
 */
import { ConfigSchema, configTemplate, type AppConfig } from '../../../src/config-schema';
import type { RunState, AppEvent, FeedCard, ActionType } from '../../../src/types';

const CONFIG_KEY = 'config';
const STATE_KEY = 'runtimeState';

export const EXT_DEFAULT_TOPICS = ['大黄', 'EA', '黄金', '外汇'];

const OLD_DEFAULT_TOPICS = ['AI 工具', '效率工具', '读书笔记'];

export async function getConfig(): Promise<AppConfig> {
  const result = await chrome.storage.local.get(CONFIG_KEY);
  if (!result[CONFIG_KEY]) {
    const defaults = ConfigSchema.parse(JSON.parse(configTemplate()));
    // 扩展版默认只读阶段 1，最小值上限比 CLI 版保守
    defaults.task.stage = 1;
    // 默认兴趣主题：大黄 / EA / 黄金 / 外汇
    defaults.task.interestTopics = [...EXT_DEFAULT_TOPICS];
    defaults.ai.baseUrl = 'https://api.deepseek.com';
    defaults.ai.model = 'deepseek-v4-flash';
    defaults.ai.apiKeyEnv = 'DEEPSEEK_API_KEY';
    defaults.ai.extraBody = { thinking: { type: 'disabled' } };
    await chrome.storage.local.set({ [CONFIG_KEY]: defaults });
    return defaults;
  }
  const config = ConfigSchema.parse(result[CONFIG_KEY]);
  let migrated = false;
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
  // 迁移：旧版 follow 阈值 0.85 降到 0.3；用户自定义的其他阈值保留
  if (config.thresholds.follow === 0.85) {
    config.thresholds.follow = 0.3;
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
    'actionsConfirmed' | 'actionsUnknown' | 'actionsFailed' | 'draftsCreated' | 'commentsPublished',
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
    commentText?: string;
  }>;
  /** 当前详情会话：一次打开内执行该帖子的全部动作 */
  activeAction?: {
    action: ActionType; cardHash: string; title: string;
    authorName: string; authorHref: string | null; noteHref: string | null;
    commentText?: string;
    actions?: Array<{ action: 'like' | 'favorite' | 'follow' | 'comment'; text?: string }>;
    /** 详情页动作是否已执行完（下一步返回信息流） */
    done?: boolean;
  };
  /** 已进入作者主页，等待关注的目标昵称 */
  pendingFollow?: { name: string; cardHash: string };
  /** 连续无新卡片的滚动次数 */
  emptyScrolls?: number;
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
    },
    processed: [],
    queue: [],
    events: [],
  };
}

export async function getState(): Promise<PersistedState | null> {
  const result = await chrome.storage.session.get(STATE_KEY);
  return (result[STATE_KEY] as PersistedState | undefined) ?? null;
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
