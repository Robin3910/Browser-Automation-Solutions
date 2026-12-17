import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuditStore } from '../src/db';
import { Reporter } from '../src/reporter/reporter';
import { Outbox } from '../src/reporter/outbox';
import { buildReport, channelSnapshot } from '../src/reporter/build';
import type { RunSummary } from '../src/types';

const ADMIN_TOKEN = 'e2e-admin-token';
const AGENT_TOKEN = 'e2e-agent-token';

function tmpDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function summary(overrides: Partial<RunSummary> = {}): RunSummary {
  return {
    runId: 'run-e2e-1',
    cardsScanned: 10,
    cardsSkippedDuplicate: 2,
    cardsSkippedExcluded: 1,
    decisionsMade: 7,
    actionsConfirmed: 3,
    actionsUnknown: 1,
    actionsFailed: 1,
    draftsCreated: 2,
    startedAt: '2026-12-16T08:00:00.000Z',
    finishedAt: '2026-12-16T08:40:00.000Z',
    ...overrides,
  };
}

/** 尝试启动真实 Python 后台；环境缺少 fastapi 等依赖时跳过。 */
async function startPythonAdmin(): Promise<{ url: string; close: () => Promise<void> } | null> {
  const adminDir = path.resolve('admin');
  fs.mkdirSync(adminDir, { recursive: true });
  const dbPath = path.join(tmpDir('xhs-admin-e2e-'), 'admin.db');
  const env = {
    ...process.env,
    ADMIN_DB_PATH: dbPath,
    ADMIN_BOOTSTRAP_ADMIN_TOKEN: ADMIN_TOKEN,
    ADMIN_BOOTSTRAP_AGENT_TOKEN: AGENT_TOKEN,
    ADMIN_BOOTSTRAP_AGENT_ACCOUNT: 'acc-e2e',
    ADMIN_ACCOUNTS: 'acc-e2e:端到端账号',
  };
  const child = await import('node:child_process').then(({ spawn }) =>
    spawn('python', ['-m', 'xhs_admin', '--host', '127.0.0.1', '--port', '0'], {
      cwd: adminDir,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    }),
  );
  const url = await new Promise<string | null>((resolve) => {
    let buffer = '';
    const timer = setTimeout(() => resolve(null), 15_000);
    const onData = (chunk: Buffer) => {
      buffer += chunk.toString();
      const match = buffer.match(/https?:\/\/127\.0\.0\.1:\d+/);
      if (match) {
        clearTimeout(timer);
        resolve(match[0]);
      }
    };
    // uvicorn 的启动日志默认走 stderr，两边都监听
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('exit', () => {
      clearTimeout(timer);
      resolve(null);
    });
  });
  if (!url) {
    child.kill();
    return null;
  }
  return {
    url,
    close: () =>
      new Promise<void>((resolve) => {
        child.once('exit', () => resolve());
        child.kill();
      }),
  };
}

test.describe('Reporter', () => {
  test('buildReport 白名单化配置并统计动作', () => {
    const dir = tmpDir('xhs-reporter-');
    const store = new AuditStore(dir);
    store.saveRun('run-e2e-1', 3, summary(), '2026-12-16T08:00:00.000Z');
    store.saveAction('run-e2e-1', 'h1', 'like', 'confirmed', null, null);
    store.saveAction('run-e2e-1', 'h2', 'like', 'failed', null, null, '按钮不存在');
    store.saveAction('run-e2e-1', 'h3', 'follow', 'unknown', null, null);

    const report = buildReport({
      store,
      summary: summary(),
      status: 'finished',
      accountId: 'acc-e2e',
      accountLabel: '端到端账号',
      config: {
        stage: 3,
        interestTopics: ['AI 工具'],
        apiKey: 'sk-should-not-leak',
        actions: { like: { enabled: true, dailyLimit: 100, cooldownMs: 0 } },
      },
      client: { type: 'node', version: '0.1.0' },
      timezone: 'Asia/Shanghai',
    });

    expect(report.runId).toBe('run-e2e-1');
    expect(report.account.accountId).toBe('acc-e2e');
    expect(report.actions).toHaveLength(3);
    expect(report.actionCounts.like.confirmed).toBe(1);
    expect(report.actionCounts.like.failed).toBe(1);
    expect(report.actionCounts.follow.unknown).toBe(1);
    expect(report.actions.find((a) => a.action === 'like' && a.outcome === 'failed')?.failureReason).toBe('按钮不存在');
    const text = JSON.stringify(report);
    expect(text).not.toContain('sk-should-not-leak');
    expect(text).not.toContain('apiKey');
    expect(report.configSnapshot).toEqual(
      channelSnapshot({
        stage: 3,
        interestTopics: ['AI 工具'],
        actions: { like: { enabled: true, dailyLimit: 100, cooldownMs: 0 } },
      }),
    );
    store.close();
  });

  test('buildReport 兼容扩展 camelCase 行并跳过坏行', () => {
    const report = buildReport({
      actionRows: [
        { textHash: 'h1', action: 'like', outcome: 'confirmed', createdAt: '2026-12-16T08:00:01.000Z' },
        { textHash: 'h2', action: 'favorite', outcome: 'already', createdAt: '2026-12-16T08:00:02.000Z', failureReason: null },
        { postHash: 'h3', action: 'follow', outcome: 'failed', createdAt: '2026-12-16T08:00:03.000Z' },
        { action: 'like', outcome: 'confirmed' },
        { textHash: 'h4', action: 'like', outcome: 'confirmed', createdAt: undefined },
      ],
      summary: summary(),
      status: 'finished',
      accountId: 'acc-ext',
      config: {},
      client: { type: 'extension', version: '0.1.0' },
    });

    expect(report.actions).toHaveLength(3);
    expect(report.actions.map((a) => a.postHash)).toEqual(['h1', 'h2', 'h3']);
    expect(report.actions.every((a) => a.createdAt && a.createdAt !== 'undefined')).toBe(true);
    expect(report.actionCounts.like.confirmed).toBe(1);
    expect(report.actionCounts.favorite.already).toBe(1);
    expect(report.actionCounts.follow.failed).toBe(1);
  });

  test('Outbox 持久化并支持失败退避与出队', () => {
    const dir = tmpDir('xhs-outbox-');
    const outbox = new Outbox(path.join(dir, 'outbox.json'));
    outbox.enqueue({ id: 'a', payload: { x: 1 } });
    outbox.enqueue({ id: 'b', payload: { x: 2 } });
    expect(outbox.pending()).toHaveLength(2);

    outbox.markAttempt('a', 'boom');
    const a = outbox.all().find((i) => i.id === 'a')!;
    expect(a.attempts).toBe(1);
    expect(a.lastError).toBe('boom');
    expect(Date.parse(a.nextAttemptAt)).toBeGreaterThan(Date.now());
    expect(outbox.pending().map((i) => i.id)).toEqual(['b']); // 'a' 在退避期内不再重试

    outbox.remove('b');
    expect(outbox.all().map((i) => i.id)).toEqual(['a']);

    // 重新打开仍能读到
    const reopened = new Outbox(path.join(dir, 'outbox.json'));
    expect(reopened.all().map((i) => i.id)).toEqual(['a']);
  });

  test('Reporter 上报失败进入 outbox，恢复后补报成功', async () => {
    const dir = tmpDir('xhs-reporter-retry-');
    const outbox = new Outbox(path.join(dir, 'outbox.json'));
    let fail = true;
    const sent: unknown[] = [];
    const reporter = new Reporter({
      endpoint: 'http://127.0.0.1:1',
      token: 't',
      accountId: 'acc-e2e',
      accountLabel: '端到端账号',
      clientVersion: '0.1.0',
      outbox,
      timeoutMs: 500,
      fetchImpl: async (_url, init) => {
        if (fail) throw new Error('network down');
        sent.push(JSON.parse(String(init?.body)));
        return { ok: true, status: 200, text: async () => '{"ok":true}' } as unknown as Response;
      },
    });
    const report = buildReport({ summary: summary(), status: 'finished', accountId: 'acc-e2e', config: {} });

    const first = await reporter.submit(report);
    expect(first.ok).toBe(false);
    expect(outbox.all()).toHaveLength(1);

    // 让退避立即到期
    const item = outbox.all()[0];
    outbox.update(item.id, { nextAttemptAt: new Date(0).toISOString() });
    fail = false;
    const flushed = await reporter.flush();
    expect(flushed).toEqual({ sent: 1, failed: 0 });
    expect(outbox.all()).toHaveLength(0);
    expect(sent).toHaveLength(1);
  });

  test('同一 runId 重复上报在后台幂等（真实 Python 后台）', async () => {
    const admin = await startPythonAdmin();
    test.skip(admin === null, 'Python 后台依赖不可用');
    const dir = tmpDir('xhs-reporter-e2e-');
    const store = new AuditStore(dir);
    store.saveRun('run-e2e-1', 3, summary(), '2026-12-16T08:00:00.000Z');
    store.saveAction('run-e2e-1', 'h1', 'like', 'confirmed', null, null);
    store.saveAction('run-e2e-1', 'h2', 'favorite', 'already', null, null);

    const reporter = new Reporter({
      endpoint: admin!.url,
      token: AGENT_TOKEN,
      accountId: 'acc-e2e',
      accountLabel: '端到端账号',
      clientVersion: '0.1.0',
      outbox: new Outbox(path.join(dir, 'outbox.json')),
      timeoutMs: 5000,
    });
    const report = buildReport({ store, summary: summary(), status: 'finished', accountId: 'acc-e2e', accountLabel: '端到端账号', config: {} });
    try {
      const first = await reporter.submit(report);
      expect(first.ok, `上报失败: ${first.error}`).toBe(true);
      const second = await reporter.submit(report);
      expect(second.ok, `重复上报失败: ${second.error}`).toBe(true);
      const body = JSON.parse(second.body ?? '{}');
      expect(body.duplicate).toBe(true);

      const runs = await fetch(`${admin!.url}/api/v1/runs`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
      }).then((r) => r.json());
      expect(runs.total).toBe(1);
      const actions = await fetch(`${admin!.url}/api/v1/actions`, {
        headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
      }).then((r) => r.json());
      expect(actions.total).toBe(2);
    } finally {
      await admin!.close();
      store.close();
    }
  });
});
