/**
 * 共享类型定义。
 * 与安卓执行器共用同一套判定协议（见《小红书AI互动助手技术方案》5.3）。
 */

export type PostType =
  | 'tutorial'
  | 'experience'
  | 'ad'
  | 'giveaway'
  | 'controversial'
  | 'other';

export type ActionType = 'like' | 'favorite' | 'follow';
export type SuggestedAction = ActionType | 'draft_comment';

/** 从信息流卡片提取出的结构化内容（AI 输入 / 审计原文） */
export interface FeedCard {
  /** 卡片在当前页面的序号（调试用） */
  index: number;
  /** 帖子链接（Web 端通常为 /explore/<id>），可能为空 */
  noteHref: string | null;
  /** 平台帖子唯一 ID（从链接或卡片 data-note-id 解析），跨任务去重用 */
  noteId?: string | null;
  title: string;
  excerpt: string;
  authorName: string;
  authorHref: string | null;
  hashtags: string[];
  /** 封面图地址（用于多模态识别；可能为空） */
  coverUrl?: string | null;
}

/** 大模型输出（经 zod 校验后） */
export interface AIDecision {
  relevance_score: number;
  topics: string[];
  post_type: PostType;
  author_recommendation: {
    should_follow: boolean;
    reason: string;
  };
  suggested_actions: SuggestedAction[];
  confidence: number;
  risk_flags: string[];
  reason: string;
  /** 当 suggested_actions 含 draft_comment 时给出的评论草稿 */
  comment_draft: string | null;
}

/** 策略引擎裁决结果 */
export interface PolicyVerdict {
  approved: ActionType[];
  rejected: Array<{ action: ActionType; reason: string }>;
  /** 是否命中排除词等本地规则（命中时不调用 AI） */
  blocked: boolean;
  blockReason?: string;
}

export type ActionOutcome = 'confirmed' | 'unknown' | 'failed' | 'already';

export interface ActionResult {
  action: ActionType;
  outcome: ActionOutcome;
  stateBefore: string | null;
  stateAfter: string | null;
  failureReason?: string;
}

/** 页面状态机（方案 5.2） */
export type PageState =
  | 'start_check'
  | 'feed'
  | 'detail'
  | 'author_page'
  | 'captcha'
  | 'login'
  | 'unknown';

/** 任务运行状态 */
export type RunState =
  | 'idle'
  | 'running'
  | 'paused'
  | 'stopping'
  | 'stopped'
  | 'finished'
  | 'error';

export type EventLevel = 'info' | 'warn' | 'error' | 'action';

export interface AppEvent {
  at: string;
  level: EventLevel;
  type: string;
  message: string;
  data?: Record<string, unknown>;
}

export interface RunSummary {
  runId: string;
  cardsScanned: number;
  cardsSkippedDuplicate: number;
  cardsSkippedExcluded: number;
  decisionsMade: number;
  actionsConfirmed: number;
  actionsUnknown: number;
  actionsFailed: number;
  draftsCreated: number;
  startedAt: string;
  finishedAt?: string;
}
