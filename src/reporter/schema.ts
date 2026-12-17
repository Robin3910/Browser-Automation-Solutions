/**
 * 上报数据契约（schemaVersion 1）。
 * 与后台 admin/xhs_admin/schemas.py 保持一致；后台忽略未知字段。
 */

export const REPORT_SCHEMA_VERSION = 1;

export type ReportClientType = 'node' | 'extension';
export type ReportRunStatus = 'running' | 'finished' | 'stopped' | 'error' | 'aborted';

export interface ReportOutcomeCounts {
  confirmed: number;
  already: number;
  unknown: number;
  failed: number;
}

export interface ReportActionCounts {
  like: ReportOutcomeCounts;
  favorite: ReportOutcomeCounts;
  follow: ReportOutcomeCounts;
  comment: { drafted: number; published: number };
}

export interface ReportActionEvent {
  postHash: string;
  action: string;
  outcome: string;
  createdAt: string;
  failureReason?: string | null;
  postTitle?: string | null;
}

export interface RunReport {
  schemaVersion: number;
  runId: string;
  client: { type: ReportClientType; version: string };
  account: { platform: string; accountId: string; label?: string | null };
  device?: { name?: string | null };
  stage: number;
  status: ReportRunStatus;
  startedAt: string;
  finishedAt?: string | null;
  timezone?: string | null;
  summary: {
    cardsScanned: number;
    cardsSkippedDuplicate: number;
    cardsSkippedExcluded: number;
    decisionsMade: number;
    actionsConfirmed: number;
    actionsUnknown: number;
    actionsFailed: number;
    draftsCreated: number;
  };
  actionCounts: ReportActionCounts;
  actions: ReportActionEvent[];
  configSnapshot?: Record<string, unknown> | null;
}

export function emptyOutcomeCounts(): ReportOutcomeCounts {
  return { confirmed: 0, already: 0, unknown: 0, failed: 0 };
}

export function emptyActionCounts(): ReportActionCounts {
  return {
    like: emptyOutcomeCounts(),
    favorite: emptyOutcomeCounts(),
    follow: emptyOutcomeCounts(),
    comment: { drafted: 0, published: 0 },
  };
}
