/**
 * 线索上报契约（扩展 → 管理后台 /api/v1/leads/reports）。
 * 与互动任务的 RunReport 完全分开，后台用独立表存储。
 */
import type { LeadRecord, LeadRunSummary } from './types';

export const LEAD_SCHEMA_VERSION = 1;

export interface LeadInteractionRow {
  leadKey: string;
  platformUserId: string;
  action: 'follow' | 'like';
  outcome: string;
  targetHash: string;
  createdAt: string;
}

export interface LeadReport {
  schemaVersion: number;
  runId: string;
  client: { type: 'extension'; version: string };
  account: { platform: string; accountId: string; label: string | null };
  device: { name: string | null };
  startedAt: string;
  finishedAt: string | null;
  timezone: string | null;
  summary: LeadRunSummary;
  leads: LeadRecord[];
  interactions: LeadInteractionRow[];
}
