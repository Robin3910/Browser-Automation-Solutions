import { test, expect } from '@playwright/test';
import { buildWecomPayload, markNotified, shouldNotify, NOTIFIED_KEY } from '../src/notify';
import { notifyTask } from '../extension/src/shared/notifier';
import { ConfigSchema } from '../src/config-schema';

const baseConfig = ConfigSchema.parse({
  task: { interestTopics: ['外汇'] },
  notify: { webhookUrl: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=test' },
});

test.describe('企业微信推送（纯逻辑）', () => {
  test('shouldNotify：按事件类型与开关判断', () => {
    const on = { enabled: true, webhookUrl: 'https://x', onFinished: true, onPaused: true };
    expect(shouldNotify(on, { status: 'finished' })).toBe(true);
    expect(shouldNotify(on, { status: 'paused' })).toBe(true);
    expect(shouldNotify({ ...on, onPaused: false }, { status: 'paused' })).toBe(false);
    expect(shouldNotify({ ...on, onFinished: false }, { status: 'stopped' })).toBe(false);
    expect(shouldNotify({ ...on, webhookUrl: '' }, { status: 'finished' })).toBe(false);
    expect(shouldNotify({ ...on, enabled: false }, { status: 'finished' })).toBe(false);
  });

  test('消息体包含状态、原因与统计', () => {
    const payload = buildWecomPayload({
      runId: 'r1', taskLabel: '信息流互动任务', status: 'paused',
      reason: '出现安全验证，请人工处理后恢复', stats: { 点赞: 3, 收藏: 1 }, accountLabel: '账号A',
    });
    expect(payload.msgtype).toBe('markdown');
    const content = payload.markdown.content;
    expect(content).toContain('任务暂停');
    expect(content).toContain('信息流互动任务');
    expect(content).toContain('出现安全验证');
    expect(content).toContain('点赞 3');
    expect(content).toContain('账号A');
  });

  test('markNotified：同一运行同一状态同一原因只推一次', () => {
    const first = markNotified(undefined, { runId: 'r1', status: 'paused', reason: '登录失效' });
    expect(first.duplicate).toBe(false);
    const second = markNotified(first.sent, { runId: 'r1', status: 'paused', reason: '登录失效' });
    expect(second.duplicate).toBe(true);
    const other = markNotified(first.sent, { runId: 'r1', status: 'paused', reason: '验证码' });
    expect(other.duplicate).toBe(false);
  });
});

test.describe('企业微信推送（后台 notifier）', () => {
  function installChrome() {
    const data: Record<string, unknown> = {};
    (globalThis as unknown as { chrome: unknown }).chrome = {
      storage: {
        local: {
          get: async (key: string) => (key in data ? { [key]: data[key] } : {}),
          set: async (patch: Record<string, unknown>) => Object.assign(data, patch),
        },
      },
    };
    return data;
  }

  test('发送 markdown 到 webhook，并记录已推送', async () => {
    const data = installChrome();
    const calls: Array<{ url: string; body: string }> = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body) });
      return { ok: true, status: 200, text: async () => '{"errcode":0,"errmsg":"ok"}' } as Response;
    }) as unknown as typeof fetch;

    const result = await notifyTask(baseConfig, { runId: 'r1', taskLabel: '信息流互动任务', status: 'finished' }, fetchImpl);
    expect(result.ok).toBe(true);
    expect(calls[0]!.url).toContain('qyapi.weixin.qq.com');
    expect(JSON.parse(calls[0]!.body).msgtype).toBe('markdown');
    expect((data[NOTIFIED_KEY] as string[]).length).toBe(1);
  });

  test('重复事件不重复发送', async () => {
    installChrome();
    let count = 0;
    const fetchImpl = (async () => {
      count += 1;
      return { ok: true, status: 200, text: async () => '{"errcode":0}' } as Response;
    }) as unknown as typeof fetch;
    await notifyTask(baseConfig, { runId: 'r2', taskLabel: '互动', status: 'paused', reason: '登录失效' }, fetchImpl);
    const second = await notifyTask(baseConfig, { runId: 'r2', taskLabel: '互动', status: 'paused', reason: '登录失效' }, fetchImpl);
    expect(count).toBe(1);
    expect(second.skipped).toContain('已推送');
  });

  test('企业微信返回 errcode 非 0 视为失败且不记录', async () => {
    const data = installChrome();
    const fetchImpl = (async () => ({ ok: true, status: 200, text: async () => '{"errcode":93017,"errmsg":"invalid json request"}' } as Response)) as unknown as typeof fetch;
    const result = await notifyTask(baseConfig, { runId: 'r3', taskLabel: '互动', status: 'finished' }, fetchImpl);
    expect(result.ok).toBe(false);
    expect(result.error).toContain('93017');
    expect(data[NOTIFIED_KEY]).toBeUndefined();
  });

  test('webhook 未配置时跳过且不发送', async () => {
    installChrome();
    let called = false;
    const fetchImpl = (async () => { called = true; return {} as Response; }) as unknown as typeof fetch;
    const config = ConfigSchema.parse({ task: { interestTopics: ['外汇'] } });
    const result = await notifyTask(config, { runId: 'r4', taskLabel: '互动', status: 'finished' }, fetchImpl);
    expect(result.ok).toBe(false);
    expect(result.skipped).toBeTruthy();
    expect(called).toBe(false);
  });
});
