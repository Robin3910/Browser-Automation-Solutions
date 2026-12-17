/**
 * 扩展版数据上报（管理后台）：
 * - outbox 存在 chrome.storage.local，MV3 service worker 被回收也不会丢
 * - 只在后台 SW 内 fetch；host_permissions 需要包含后台域名
 */
import type { RunReport } from '../../../src/reporter/schema';

const OUTBOX_KEY = 'reportOutbox';
const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];
const MAX_ATTEMPTS_PER_FLUSH = 5;

export interface OutboxItem {
  id: string;
  payload: RunReport;
  attempts: number;
  nextAttemptAt: string;
  lastError?: string;
  createdAt: string;
}

export interface ReportingConfig {
  endpoint: string;
  token: string;
  accountId: string;
  accountLabel: string;
  deviceName: string;
  timeoutMs: number;
}

async function loadOutbox(): Promise<OutboxItem[]> {
  const result = await chrome.storage.local.get(OUTBOX_KEY);
  const raw = result[OUTBOX_KEY];
  return Array.isArray(raw) ? (raw as OutboxItem[]) : [];
}

async function saveOutbox(items: OutboxItem[]): Promise<void> {
  await chrome.storage.local.set({ [OUTBOX_KEY]: items });
}

/** 同一 runId 只保留最新一份，重复入队即覆盖 */
export async function enqueue(item: RunReport): Promise<void> {
  const items = (await loadOutbox()).filter((existing) => existing.id !== item.runId);
  items.push({
    id: item.runId,
    payload: item,
    attempts: 0,
    nextAttemptAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  });
  await saveOutbox(items);
}

export async function pending(now = Date.now()): Promise<OutboxItem[]> {
  return (await loadOutbox()).filter((item) => Date.parse(item.nextAttemptAt) <= now);
}

export async function all(): Promise<OutboxItem[]> {
  return loadOutbox();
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

async function remove(id: string): Promise<void> {
  await saveOutbox((await loadOutbox()).filter((item) => item.id !== id));
}

export interface SendResult {
  ok: boolean;
  status?: number;
  error?: string;
}

/** 发送一份 report（不写 outbox）。注入 fetch 便于测试。 */
export async function sendReport(
  config: ReportingConfig,
  report: RunReport,
  fetchImpl: typeof fetch = fetch,
): Promise<SendResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 10_000);
  try {
    const response = await fetchImpl(`${config.endpoint.replace(/\/$/, '')}/api/v1/reports`, {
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

/** 上报一次运行；失败进入 outbox 等补报。 */
export async function submit(
  config: ReportingConfig,
  report: RunReport,
  fetchImpl?: typeof fetch,
): Promise<SendResult> {
  const result = await sendReport(config, report, fetchImpl);
  if (!result.ok) {
    await enqueue(report);
    await markAttempt(report.runId, result.error ?? `HTTP ${result.status}`);
  }
  return result;
}

/** 冲刷 outbox 中到期的条目（每次 alarm 顺带执行）。 */
export async function flush(config: ReportingConfig, fetchImpl?: typeof fetch): Promise<{ sent: number; failed: number }> {
  const items = (await pending()).slice(0, MAX_ATTEMPTS_PER_FLUSH);
  let sent = 0;
  let failed = 0;
  for (const item of items) {
    const result = await sendReport(config, item.payload, fetchImpl);
    if (result.ok) {
      await remove(item.id);
      sent += 1;
    } else {
      await markAttempt(item.id, result.error ?? `HTTP ${result.status}`);
      failed += 1;
    }
  }
  return { sent, failed };
}
