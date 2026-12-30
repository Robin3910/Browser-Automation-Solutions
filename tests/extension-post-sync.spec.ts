import { test, expect } from '@playwright/test';
import { checkRemote, pushInteractions } from '../extension/src/shared/post-sync';
import type { ReportingConfig } from '../extension/src/shared/reporter';
import type { PostInteractionRecord } from '../extension/src/shared/idb-audit';

/** post-sync 的请求体与失败语义测试（注入 fetch，不访问真实网络） */

const config: ReportingConfig = {
  endpoint: 'https://admin.example.com/',
  token: 'test-token',
  accountId: 'acc-01',
  accountLabel: '账号A',
  deviceName: '',
  timeoutMs: 5000,
};

const record: PostInteractionRecord = {
  postKey: 'xhs:abc123',
  noteId: 'abc123',
  title: '黄金行情',
  authorName: '老王',
  noteHref: 'https://www.xiaohongshu.com/explore/abc123',
  actions: { like: true, comment: true },
  firstDoneAt: '2026-12-18T06:00:00Z',
  lastDoneAt: '2026-12-18T06:05:00Z',
  syncedAt: null,
};

test('pushInteractions 发送到 /api/v1/posts/interactions 并带 Bearer token', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fakeFetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ ok: true, stored: 1 }), { status: 200 });
  }) as unknown as typeof fetch;

  const result = await pushInteractions(config, [record], undefined, fakeFetch);
  expect(result.ok).toBe(true);
  expect(calls[0]!.url).toBe('https://admin.example.com/api/v1/posts/interactions');
  expect((calls[0]!.init?.headers as Record<string, string>).Authorization).toBe('Bearer test-token');
  const body = JSON.parse(String(calls[0]!.init?.body));
  expect(body.accountId).toBe('acc-01');
  expect(body.items[0]).toMatchObject({ postKey: 'xhs:abc123', actions: { like: true, comment: true } });
});

test('checkRemote 带上当前账号，避免查到其他账号的记录', async () => {
  let body: Record<string, unknown> = {};
  const fakeFetch = (async (_url: string, init?: RequestInit) => {
    body = JSON.parse(String(init?.body));
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
  await checkRemote(config, ['xhs:abc123'], undefined, fakeFetch);
  expect(body).toEqual({ accountId: 'acc-01', postKeys: ['xhs:abc123'] });
});

test('dedup.endpoint 覆盖时使用该地址', async () => {
  let seen = '';
  const fakeFetch = (async (url: string) => {
    seen = url;
    return new Response('{}', { status: 200 });
  }) as unknown as typeof fetch;
  await checkRemote(config, ['xhs:abc123'], 'http://127.0.0.1:3130', fakeFetch);
  expect(seen).toBe('http://127.0.0.1:3130/api/v1/posts/check');
});

test('服务器不可达时返回失败而不抛异常（调用方继续跑）', async () => {
  const failing = (async () => { throw new Error('network down'); }) as unknown as typeof fetch;
  const pushed = await pushInteractions(config, [record], undefined, failing);
  expect(pushed.ok).toBe(false);
  expect(pushed.error).toContain('network down');
  const checked = await checkRemote(config, ['xhs:abc123'], undefined, failing);
  expect(checked.ok).toBe(false);
});

test('checkRemote 解析服务器已互动集合', async () => {
  const fakeFetch = (async () => new Response(JSON.stringify({
    done: { 'xhs:abc123': { actions: { like: true }, lastDoneAt: '2026-12-18T06:00:00Z' } },
  }), { status: 200 })) as unknown as typeof fetch;
  const result = await checkRemote(config, ['xhs:abc123'], undefined, fakeFetch);
  expect(result.ok).toBe(true);
  expect(result.done?.['xhs:abc123']?.actions).toEqual({ like: true });
});

test('空列表不发请求', async () => {
  let called = false;
  const fakeFetch = (async () => { called = true; return new Response('{}'); }) as unknown as typeof fetch;
  expect((await pushInteractions(config, [], undefined, fakeFetch)).ok).toBe(true);
  expect((await checkRemote(config, [], undefined, fakeFetch)).ok).toBe(true);
  expect(called).toBe(false);
});
