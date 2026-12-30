/**
 * 跨任务帖子去重同步（管理后台）：
 * - 本地权威记录在 IndexedDB 的 post_interactions（idb-audit）
 * - 成功互动后尽力上报 POST /api/v1/posts/interactions（幂等 upsert）
 * - 任务开始时 POST /api/v1/posts/check 拉取服务器已互动集合合并到本地
 * - 服务器不可达时直接返回失败，调用方继续跑（本地记录仍然生效）
 */
import type { ReportingConfig } from './reporter';
import type { PostInteractionRecord } from './idb-audit';

export interface PostSyncResult {
  ok: boolean;
  status?: number;
  error?: string;
}

export interface RemoteInteractionInfo {
  actions?: Record<string, boolean>;
  lastDoneAt?: string;
}

function baseUrl(config: ReportingConfig, endpointOverride?: string): string {
  const base = endpointOverride?.trim() || config.endpoint;
  return `${base.replace(/\/$/, '')}/api/v1/posts`;
}

async function request<T>(
  url: string,
  config: ReportingConfig,
  body: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; status?: number; data?: T; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 10_000);
  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.token}` },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return { ok: false, status: response.status, error: `HTTP ${response.status}: ${text.slice(0, 200)}` };
    }
    const data = (await response.json().catch(() => undefined)) as T | undefined;
    return { ok: true, status: response.status, data };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  } finally {
    clearTimeout(timer);
  }
}

/** 上报一批互动记录（服务端按 (account, postKey) 幂等合并） */
export async function pushInteractions(
  config: ReportingConfig,
  records: PostInteractionRecord[],
  endpointOverride?: string,
  fetchImpl?: typeof fetch,
): Promise<PostSyncResult> {
  if (!records.length) return { ok: true };
  const items = records.map((r) => ({
    postKey: r.postKey,
    noteId: r.noteId,
    title: r.title,
    authorName: r.authorName,
    noteHref: r.noteHref,
    actions: r.actions,
    doneAt: r.lastDoneAt,
  }));
  const result = await request(baseUrl(config, endpointOverride) + '/interactions', config, { accountId: config.accountId, items }, fetchImpl);
  return { ok: result.ok, status: result.status, error: result.error };
}

/** 查询服务器上已互动过的帖子集合 */
export async function checkRemote(
  config: ReportingConfig,
  postKeys: string[],
  endpointOverride?: string,
  fetchImpl?: typeof fetch,
): Promise<{ ok: boolean; done?: Record<string, RemoteInteractionInfo>; error?: string }> {
  if (!postKeys.length) return { ok: true, done: {} };
  const result = await request<{ done?: Record<string, RemoteInteractionInfo> }>(
    baseUrl(config, endpointOverride) + '/check', config, { accountId: config.accountId, postKeys }, fetchImpl,
  );
  return result.ok ? { ok: true, done: result.data?.done ?? {} } : { ok: false, error: result.error };
}
