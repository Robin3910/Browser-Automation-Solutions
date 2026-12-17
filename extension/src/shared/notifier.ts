/**
 * 扩展版企业微信推送：
 * - webhook 地址存在配置里，由用户在侧边栏填写
 * - 只在后台 SW 内 fetch；host_permissions 需包含 qyapi.weixin.qq.com
 * - 同一运行同一状态只推送一次（去重记录存 chrome.storage.local）
 */
import { buildWecomPayload, markNotified, NOTIFIED_KEY, shouldNotify, type NotifyEvent } from '../../../src/notify';
import type { AppConfig } from '../../../src/config-schema';

export type { NotifyEvent } from '../../../src/notify';

export interface NotifyResult {
  ok: boolean;
  skipped?: string;
  error?: string;
}

async function loadSent(): Promise<string[]> {
  const result = await chrome.storage.local.get(NOTIFIED_KEY);
  const raw = result[NOTIFIED_KEY];
  return Array.isArray(raw) ? (raw as string[]) : [];
}

/**
 * 推送一条任务通知（任务完成 / 暂停卡住）。
 * 任何失败都只返回错误，绝不影响主任务流程。
 */
export async function notifyTask(config: AppConfig, event: NotifyEvent, fetchImpl: typeof fetch = fetch): Promise<NotifyResult> {
  const notify = config.notify;
  if (!shouldNotify(notify, event)) return { ok: false, skipped: '推送未开启或 webhook 未配置' };

  const sent = await loadSent();
  const { key, sent: next, duplicate } = markNotified(sent, event);
  if (duplicate) return { ok: false, skipped: `已推送过：${key}` };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetchImpl(notify.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildWecomPayload(event)),
      signal: controller.signal,
    });
    const text = await response.text().catch(() => '');
    let errcode: number | undefined;
    try { errcode = (JSON.parse(text) as { errcode?: number }).errcode; } catch { /* 非 JSON 响应 */ }
    if (!response.ok || (errcode !== undefined && errcode !== 0)) {
      return { ok: false, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
    }
    await chrome.storage.local.set({ [NOTIFIED_KEY]: next });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  } finally {
    clearTimeout(timer);
  }
}
