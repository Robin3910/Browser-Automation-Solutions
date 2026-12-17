/**
 * 线索数据上报：复用 reporting.endpoint/token 配置，独立 outbox 与接口
 * （POST /api/v1/leads/reports）。失败进 outbox，后续 alarm 自动补报。
 */
import type { LeadReport } from '../../../src/lead/report';
import type { ReportingConfig } from './reporter';

const OUTBOX_KEY = 'leadReportOutbox';
const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];

interface OutboxItem {
  id: string;
  payload: LeadReport;
  attempts: number;
  nextAttemptAt: string;
  lastError?: string;
  createdAt: string;
}

export interface LeadSendResult {
  ok: boolean;
  status?: number;
  error?: string;
}

async function loadOutbox(): Promise<OutboxItem[]> {
  const result = await chrome.storage.local.get(OUTBOX_KEY);
  const raw = result[OUTBOX_KEY];
  return Array.isArray(raw) ? (raw as OutboxItem[]) : [];
}

async function saveOutbox(items: OutboxItem[]): Promise<void> {
  await chrome.storage.local.set({ [OUTBOX_KEY]: items });
}

export async function sendLeadReport(
  config: ReportingConfig,
  report: LeadReport,
  fetchImpl: typeof fetch = fetch,
): Promise<LeadSendResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 10_000);
  try {
    const response = await fetchImpl(`${config.endpoint.replace(/\/$/, '')}/api/v1/leads/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.token}` },
      body: JSON.stringify(report),
      signal: controller.signal,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return { ok: false, status: response.status, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
    }
    return { ok: true, status: response.status };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  } finally {
    clearTimeout(timer);
  }
}

async function markAttempt(id: string, error: string): Promise<void> {
  const items = await loadOutbox();
  const item = items.find((i) => i.id === id);
  if (!item) return;
  const attempts = item.attempts + 1;
  const delay = BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)] ?? BACKOFF_MS[BACKOFF_MS.length - 1]!;
  item.attempts = attempts;
  item.lastError = error;
  item.nextAttemptAt = new Date(Date.now() + delay).toISOString();
  await saveOutbox(items);
}

export async function submitLeadReport(
  config: ReportingConfig,
  report: LeadReport,
  fetchImpl?: typeof fetch,
): Promise<LeadSendResult> {
  const result = await sendLeadReport(config, report, fetchImpl);
  if (!result.ok) {
    const items = (await loadOutbox()).filter((i) => i.id !== report.runId);
    items.push({
      id: report.runId,
      payload: report,
      attempts: 1,
      nextAttemptAt: new Date(Date.now() + BACKOFF_MS[0]!).toISOString(),
      lastError: result.error,
      createdAt: new Date().toISOString(),
    });
    await saveOutbox(items);
  }
  return result;
}

export async function flushLeadOutbox(config: ReportingConfig, fetchImpl?: typeof fetch): Promise<{ sent: number; failed: number }> {
  const now = Date.now();
  const items = (await loadOutbox()).filter((i) => Date.parse(i.nextAttemptAt) <= now).slice(0, 5);
  let sent = 0;
  let failed = 0;
  for (const item of items) {
    const result = await sendLeadReport(config, item.payload, fetchImpl);
    if (result.ok) {
      await saveOutbox((await loadOutbox()).filter((i) => i.id !== item.id));
      sent += 1;
    } else {
      await markAttempt(item.id, result.error ?? `HTTP ${result.status}`);
      failed += 1;
    }
  }
  return { sent, failed };
}
