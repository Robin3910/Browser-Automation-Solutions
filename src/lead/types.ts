/**
 * 线索挖掘共享类型：评论区采集 → 主页画像 → AI 判定 → 本地评分。
 * 与信息流互动任务完全独立（不复用 AIDecision 协议）。
 */

export type CustomerType =
  | 'retail_trader'
  | 'tech_provider'
  | 'ib_agent'
  | 'broker_staff'
  | 'marketing'
  | 'unknown';

export type AgeBand = '<20' | '20-29' | '30-39' | '40+' | 'unknown';
export type GenderBand = 'male' | 'female' | 'unknown';
export type LeadDecision = 'target' | 'maybe' | 'reject';

/** 评论区里采集到的一个评论者 */
export interface Commenter {
  /** 平台用户 id（主页链接中的 id，用于去重） */
  platformUserId: string;
  nickname: string;
  profileHref: string;
  avatarUrl: string | null;
  /** 该评论者的评论内容（用于 AI 判定的一小段文本） */
  commentSnippet: string;
}

/** 从个人主页采集到的画像 */
export interface ProfileSnapshot {
  platformUserId: string;
  nickname: string;
  profileHref: string;
  avatarUrl: string | null;
  bio: string;
  ipLocation: string;
  followers: number | null;
  following: number | null;
  likesAndCollects: number | null;
  genderHint: GenderBand;
  /** 近期帖子的标题/摘要/话题（不含图片） */
  posts: Array<{
    noteHref: string | null;
    title: string;
    excerpt: string;
    hashtags: string[];
  }>;
}

/** 大模型对画像的结构化判定（经 zod 校验） */
export interface LeadAIDecision {
  customer_type: CustomerType;
  is_ib_or_broker: boolean;
  ib_evidence: string[];
  age_band: AgeBand;
  age_confidence: number;
  gender_band: GenderBand;
  trader_signals: string[];
  lifestyle_signals: string[];
  qualification_score: number;
  decision: LeadDecision;
  reasons: string[];
}

/** 本地评分结果（最终裁决） */
export interface LeadScore {
  score: number;
  decision: LeadDecision;
  reasons: string[];
  /** 是否有明确证据判定为 IB/经纪（直接淘汰） */
  hardReject: boolean;
}

/** 单条线索（本地库/上报共用） */
export interface LeadRecord {
  /** 去重键：accountId:platformUserId */
  key: string;
  platformUserId: string;
  nickname: string;
  profileHref: string;
  avatarUrl: string | null;
  bio: string;
  ipLocation: string;
  followers: number | null;
  following: number | null;
  likesAndCollects: number | null;
  customerType: CustomerType;
  isIb: boolean;
  ageBand: AgeBand;
  genderBand: GenderBand;
  score: number;
  decision: LeadDecision;
  reasons: string[];
  /** 来源：评论所在的帖子链接 */
  sourcePostHref: string | null;
  sourceCommentSnippet: string;
  /** 已执行的互动 */
  followed: boolean;
  likedCount: number;
  status: 'new' | 'qualified' | 'maybe' | 'rejected' | 'followed';
  createdAt: string;
  updatedAt: string;
}

/** 一次线索任务的汇总（上报/侧边栏展示） */
export interface LeadRunSummary {
  runId: string;
  commentsScanned: number;
  profilesOpened: number;
  targets: number;
  maybe: number;
  rejected: number;
  followed: number;
  liked: number;
  startedAt: string;
  finishedAt?: string;
}
