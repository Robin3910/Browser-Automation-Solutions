import { test, expect } from '@playwright/test';
import { buildReport } from '../src/reporter/build';
import { emptyActionCounts } from '../src/reporter/schema';
import { flush, sendReport, submit, all } from '../extension/src/shared/reporter';

type Stored = Record<string, unknown>;

/** 最小 chrome.storage.local 替身 */
function installStorage() {
  const data: Stored = {};
  (globalThis as unknown as { chrome: unknown }).chrome = {
    storage: {
      local: {
        get: async (key: string) => (key in data ? { [key]: data[key] } : {}),
        set: async (patch: Stored) => Object.assign(data, patch),
      },
    },
  };
  return data;
}

function makeReport(runId = 'ext-run-1') {
  return buildReport({
    actionRows: [
      { text_hash: 'h1', action: 'like', outcome: 'confirmed', created_at: '2026-12-17T03:01:00.000Z', failure_reason: null },
      { text_hash: 'h2', action: 'favorite', outcome: 'already', created_at: '2026-12-17T03:02:00.000Z', failure_reason: null },
      { text_hash: 'h3', action: 'follow', outcome: 'failed', created_at: '2026-12-17T03:03:00.000Z', failure_reason: '按钮不存在' },
    ],
    summary: {
      runId,
      cardsScanned: 6, cardsSkippedDuplicate: 1, cardsSkippedExcluded: 0, decisionsMade: 4,
      actionsConfirmed: 1, actionsUnknown: 0, actionsFailed: 1, draftsCreated: 1,
      commentsPublished: 0, likeConfirmed: 1, favoriteConfirmed: 1, followConfirmed: 0,
      startedAt: '2026-12-17T03:00:00.000Z', finishedAt: '2026-12-17T03:10:00.000Z',
    } as never,
    status: 'finished',
    accountId: 'acc-01',
    accountLabel: '账号A',
    config: { stage: 3, interestTopics: ['外汇'], ai: { apiKey: 'sk-secret' } },
    client: { type: 'extension', version: '0.1.0' },
  });
}

const reporting = {
  endpoint: 'http://admin.test',
  token: 't',
  accountId: 'acc-01',
  accountLabel: '账号A',
  deviceName: '',
  timeoutMs: 1000,
};

test.describe('扩展版数据上报', () => {
  test('buildReport 接受 IndexedDB 明细行并统计结果', () => {
    const report = makeReport();
    expect(report.client.type).toBe('extension');
    expect(report.actions).toHaveLength(3);
    expect(report.actionCounts.like.confirmed).toBe(1);
    expect(report.actionCounts.favorite.already).toBe(1);
    expect(report.actionCounts.follow.failed).toBe(1);
    expect(report.actionCounts).toEqual({ ...emptyActionCounts(), like: { ...emptyActionCounts().like, confirmed: 1 }, favorite: { ...emptyActionCounts().favorite, already: 1 }, follow: { ...emptyActionCounts().follow, failed: 1 } });
    expect(JSON.stringify(report)).not.toContain('sk-secret');
  });

  test('上报失败写入 outbox，恢复后 flush 补报并清空', async () => {
    installStorage();
    let fail = true;
    const sent: unknown[] = [];
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      if (fail) throw new Error('network down');
      sent.push(JSON.parse(String(init?.body)));
      return { ok: true, status: 200, text: async () => '{"ok":true}' } as unknown as Response;
    }) as unknown as typeof fetch;

    const report = makeReport();
    const first = await submit(reporting, report, fetchImpl);
    expect(first.ok).toBe(false);
    const items = await all();
    expect(items).toHaveLength(1);
    expect(items[0]!.attempts).toBe(1);

    // 退避期内 flush 不会重试
    fail = false;
    expect(await flush(reporting, fetchImpl)).toEqual({ sent: 0, failed: 0 });

    // 让退避立即到期
    const stored = ((await chrome.storage.local.get('reportOutbox')).reportOutbox ?? []) as Array<Record<string, unknown>>;
    await chrome.storage.local.set({
      reportOutbox: stored.map((i) => ({ ...i, nextAttemptAt: new Date(0).toISOString() })),
    });
    expect(await flush(reporting, fetchImpl)).toEqual({ sent: 1, failed: 0 });
    expect(await all()).toHaveLength(0);
    expect(sent).toHaveLength(1);
  });

  test('重复上报同一 runId 在 outbox 中只保留一份', async () => {
    installStorage();
    const failFetch = (async () => { throw new Error('down'); }) as unknown as typeof fetch;
    await submit(reporting, makeReport('ext-run-dup'), failFetch);
    await submit(reporting, makeReport('ext-run-dup'), failFetch);
    expect(await all()).toHaveLength(1);
  });

  test('sendReport 处理非 2xx 响应', async () => {
    installStorage();
    const fetchImpl = (async () =>
      ({ ok: false, status: 403, text: async () => '{"detail":"forbidden"}' }) as unknown as Response
    ) as unknown as typeof fetch;
    const result = await sendReport(reporting, makeReport(), fetchImpl);
    expect(result.ok).toBe(false);
    expect(result.status).toBe(403);
    expect(result.error).toContain('403');
  });
});
