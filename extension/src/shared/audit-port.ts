/**
 * 扩展版审计接口：与 Node 版 AuditStore 的方法签名保持一致，
 * 让 src/policy.ts 的 PolicyEngine 无需改动即可复用。
 */
import type { AIDecision, ActionOutcome, ActionType } from '../../../src/types';

export interface AuditPort {
  countActionsToday(action: ActionType): number;
  /** 当日已发布评论数（用于评论日上限） */
  countCommentsToday(): number;
  /** 记录一次评论发布结果 */
  saveComment(runId: string, textHash: string, outcome: ActionOutcome): Promise<void>;
  lastActionAt(action: ActionType): number | null;
  saveDecision(runId: string, textHash: string, model: string, promptVersion: string, decision: AIDecision): Promise<void>;
  saveAction(runId: string, textHash: string, action: ActionType, outcome: ActionOutcome, stateBefore: string | null, stateAfter: string | null, failureReason?: string): Promise<void>;
  registerPost(card: { title: string; excerpt: string; authorName: string }, textHash: string): Promise<boolean>;
  saveDraft(runId: string, textHash: string, postTitle: string, noteHref: string | null, draft: string): Promise<void>;
  updatePostStatus(textHash: string, status: string): Promise<void>;
  listDrafts(status?: string): Promise<Array<Record<string, unknown>>>;
  setDraftStatus(id: number, status: 'used' | 'discarded'): Promise<void>;
  recentActions(limit?: number): Promise<Array<Record<string, unknown>>>;
  /** 某次运行的动作明细（可选：上报管理后台用） */
  listActionsByRun?(runId: string, limit?: number): Promise<Array<Record<string, unknown>>>;
  /** 历史累计成功次数（按动作），跨任务累计 */
  totalsByAction(): Promise<Record<string, number>>;
  recentRuns(limit?: number): Promise<Array<Record<string, unknown>>>;
  saveRun(runId: string, stage: number, summary: unknown, startedAt: string): Promise<void>;
  finishRun(runId: string, summary: unknown): Promise<void>;
}
