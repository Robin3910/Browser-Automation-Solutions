import type { ActionType, AIDecision, FeedCard, PageState, RunState, AppEvent } from '../../../src/types';

/** 扩展内部消息协议（content script ↔ background ↔ side panel） */
export type ExtMessage =
  | { type: 'PING' }
  | { type: 'COLLECT_CARDS' }
  | { type: 'SCROLL_ONCE'; pauseMs: number }
  | { type: 'SCROLL_TO_TOP' }
  | { type: 'DETECT_STATE' }
  | { type: 'OPEN_NOTE'; href: string; title?: string }
  | { type: 'EXECUTE_ACTION'; action: ActionType; cardHash: string; title: string }
  | { type: 'EXECUTE_BATCH'; actions: Array<{ action: 'like' | 'favorite' | 'follow' | 'comment'; text?: string }>; title?: string; authorName?: string; comment?: boolean }
  | { type: 'EXECUTE_FOLLOW'; name: string }
  | { type: 'PUBLISH_COMMENT'; draft: string }
  | { type: 'FETCH_IMAGE'; url: string }
  | { type: 'SELECT_FOLDER'; folder: string }
  | { type: 'CONNECT_NOTE'; href: string | null }
  | { type: 'NAVIGATE_BACK' }
  | { type: 'GET_STATUS' }
  | { type: 'GET_CONFIG' }
  | { type: 'LIST_ACCOUNTS' }
  | { type: 'SET_CONFIG'; config: unknown }
  | { type: 'START_RUN' }
  | { type: 'PAUSE_RUN' }
  | { type: 'RESUME_RUN' }
  | { type: 'STOP_RUN' }
  | { type: 'TICK' }
  | { type: 'LIST_DRAFTS' }
  | { type: 'MARK_DRAFT'; id: number; status: 'used' | 'discarded' }
  | { type: 'EXPORT_AUDIT' }
  | { type: 'NOTIFY_TEST' }
  // ---- 线索挖掘（独立任务线） ----
  | { type: 'LEAD_COLLECT_COMMENTERS' }
  | { type: 'LEAD_SCROLL_COMMENTS'; pauseMs: number }
  | { type: 'LEAD_COLLECT_PROFILE'; maxPosts: number }
  | { type: 'LEAD_OPEN_PROFILE'; href: string }
  | { type: 'LEAD_FOLLOW'; nickname: string }
  | { type: 'LEAD_LIKE_POST'; index: number }
  | { type: 'LEAD_GO_BACK' }
  | { type: 'LEAD_GET_STATUS' }
  | { type: 'LEAD_START' }
  | { type: 'LEAD_PAUSE' }
  | { type: 'LEAD_RESUME' }
  | { type: 'LEAD_STOP' }
  | { type: 'LEAD_TICK' }
  | { type: 'LEAD_LIST' }
  | { type: 'LEAD_EXPORT' };

export interface CollectCardsResponse {
  cards: FeedCard[];
  failedParses: number;
  totalCards: number;
  pageState: PageState;
}

export interface ActionResponse {
  outcome: 'confirmed' | 'unknown' | 'failed' | 'already';
  stateBefore: string | null;
  stateAfter: string | null;
  failureReason?: string;
  /** 诊断详情：定位方式/选择器/类名/aria 状态，供日志排查 */
  diag?: string;
}

export interface StatusResponse {
  state: RunState;
  reason?: string;
  stage: number;
  summary: Record<string, number>;
  events: AppEvent[];
  tabActive: boolean;
}
