import { test, expect } from '@playwright/test';

/** 用 Playwright test 的 node 环境 + 模拟 chrome.storage 验证扩展配置持久化 */
const localStore: Record<string, unknown> = {};
const sessionStore: Record<string, unknown> = {};

(globalThis as unknown as { chrome: unknown }).chrome = {
  storage: {
    local: {
      get: async (key: string) => ({ [key]: localStore[key] }),
      set: async (obj: Record<string, unknown>) => { Object.assign(localStore, obj); },
    },
    session: {
      get: async (key: string) => ({ [key]: sessionStore[key] }),
      set: async (obj: Record<string, unknown>) => { Object.assign(sessionStore, obj); },
    },
  },
};

import { getConfig, EXT_DEFAULT_TOPICS, emptyState, saveState, getState } from '../extension/src/shared/storage';

test.beforeEach(() => {
  for (const k of Object.keys(localStore)) delete localStore[k];
  for (const k of Object.keys(sessionStore)) delete sessionStore[k];
});

test('首次安装使用默认兴趣主题（EXT_DEFAULT_TOPICS）', async () => {
  const config = await getConfig();
  expect(config.task.interestTopics).toEqual(EXT_DEFAULT_TOPICS);
  expect(config.task.stage).toBe(3);
  expect(config.task.maxCardsPerSession).toBe(30);
  expect(config.actions.like.dailyLimit).toBe(9999);
  expect(config.actions.favorite.dailyLimit).toBe(9999);
  expect(config.actions.follow.dailyLimit).toBe(9999);
  expect(config.actions.comment.dailyLimit).toBe(9999);
  expect(config.ai.baseUrl).toBe('https://api.deepseek.com');
  expect(config.ai.extraBody).toEqual({ thinking: { type: 'disabled' } });
});

test('配置写入 storage 后再次读取保留用户修改', async () => {
  const config = await getConfig();
  config.task.interestTopics = ['我的主题'];
  config.task.stage = 2;
  await (globalThis as unknown as { chrome: { storage: { local: { set: (o: unknown) => Promise<void> } } } }).chrome.storage.local.set({ config });

  const loaded = await getConfig();
  expect(loaded.task.interestTopics).toEqual(['我的主题']);
  expect(loaded.task.stage).toBe(2);
});

test('旧版默认主题自动迁移为新默认，用户自定义主题不被覆盖', async () => {
  const config = await getConfig();
  config.task.interestTopics = ['AI 工具', '效率工具', '读书笔记'];
  await (globalThis as unknown as { chrome: { storage: { local: { set: (o: unknown) => Promise<void> } } } }).chrome.storage.local.set({ config });

  const migrated = await getConfig();
  expect(migrated.task.interestTopics).toEqual(EXT_DEFAULT_TOPICS);
});

test('用户自定义主题不会被迁移逻辑覆盖', async () => {
  const config = await getConfig();
  config.task.interestTopics = ['我自己的主题A', '我自己的主题B'];
  await (globalThis as unknown as { chrome: { storage: { local: { set: (o: unknown) => Promise<void> } } } }).chrome.storage.local.set({ config });

  const loaded = await getConfig();
  expect(loaded.task.interestTopics).toEqual(['我自己的主题A', '我自己的主题B']);
});

test('运行状态持久化到 storage.session', async () => {
  const state = emptyState(1);
  state.state = 'running';
  state.summary.cardsScanned = 3;
  await saveState(state);

  const loaded = await getState();
  expect(loaded?.state).toBe('running');
  expect(loaded?.summary.cardsScanned).toBe(3);
});

test('旧版运行状态缺少新增计数时补零，不显示 undefined', async () => {
  const state = emptyState(1);
  const legacy = { ...state, summary: { ...state.summary } } as Record<string, unknown>;
  delete (legacy.summary as Record<string, unknown>).likeConfirmed;
  delete (legacy.summary as Record<string, unknown>).followConfirmed;
  await saveState(legacy as never);

  const loaded = await getState();
  expect(loaded?.summary.likeConfirmed).toBe(0);
  expect(loaded?.summary.followConfirmed).toBe(0);
  expect(loaded?.summary.favoriteConfirmed).toBe(0);
});
