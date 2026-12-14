import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

function card(n) {
  return { title: `卡片 ${n}`, excerpt: '', authorName: '', hashtags: [], noteHref: null, coverUrl: null, index: n };
}
function makeConfig(maxCards) {
  return {
    task: {
      maxCardsPerSession: maxCards, stage: 1, interestTopics: ['t'], excludeKeywords: [],
      scrollPauseMs: 500, actionPauseMs: 500, maxConsecutiveFailures: 3,
      enableExcludeFilter: false, blockedPostTypes: [], blockingRiskFlags: [],
      favoriteFolder: '', maxEmptyScrolls: 4,
    },
    browser: {}, ai: {}, thresholds: {}, actions: {}, autoComment: false,
  };
}
function makeState(scanned = 0) {
  return {
    runId: 'run-1', state: 'running', stage: 1, startedAt: new Date().toISOString(),
    summary: {
      cardsScanned: scanned, cardsSkippedDuplicate: 0, cardsSkippedExcluded: 0,
      decisionsMade: 0, actionsConfirmed: 0, actionsUnknown: 0, actionsFailed: 0,
      draftsCreated: 0, commentsPublished: 0,
    },
    processed: [], queue: [], events: [],
  };
}
async function loadBackground(page, config, state, batches = []) {
  await page.goto(pathToFileURL(path.join(__dirname, 'stubs', 'feed.html')).href);
  await page.evaluate(({ cfg, st, bs }) => {
    globalThis.__batches = bs;
    globalThis.__state = st;
    window.chrome = {
      storage: {
        local: { get: async () => ({ config: cfg }), set: async () => {} },
        session: {
          get: async () => ({ runtimeState: globalThis.__state }),
          set: async (obj) => { globalThis.__state = obj.runtimeState; },
        },
      },
      alarms: { create: async () => {}, onAlarm: { addListener() {} } },
      runtime: {
        onInstalled: { addListener() {} }, onStartup: { addListener() {} },
        onAlarm: { addListener() {} }, onMessage: { addListener() {} },
      },
      sidePanel: { setPanelBehavior: async () => {} },
      tabs: {
        query: async () => [{ id: 1, active: true }],
        sendMessage: async (_id, msg) => {
          (globalThis.__calls ??= []).push(msg.type);
          if (msg.type === 'DETECT_STATE') return { state: 'feed' };
          if (msg.type === 'COLLECT_CARDS') {
            const batch = globalThis.__batches.shift() ?? [];
            return { cards: batch, failedParses: 0, totalCards: batch.length, pageState: 'feed' };
          }
          return {};
        },
      },
    };
  }, { cfg: config, st: state, bs: batches });
  await page.addScriptTag({ path: 'dist-extension-test/background.js' });
  const exposed = await page.evaluate(() => typeof globalThis.__xhsStep);
  if (exposed !== 'function') throw new Error(`bundle did not expose __xhsStep (got ${exposed})`);
}

test('累计扫描数达到配置目标后任务结束', async ({ page }) => {
  const config = makeConfig(1);
  const state = makeState();
  state.queue = [{ cardHash: 'h1', noteHref: null }];
  state.cardsCache = { h1: card(1) };
  await loadBackground(page, config, state);

  await page.evaluate(() => globalThis.__xhsStep());

  const result = await page.evaluate(() => ({
    state: globalThis.__state.state,
    scanned: globalThis.__state.summary.cardsScanned,
    rounds: globalThis.__state.completedRounds ?? 0,
  }));
  expect(result).toEqual({ state: 'finished', scanned: 1, rounds: 0 });
});

test('未达到目标时继续滚动并把新卡片入队', async ({ page }) => {
  const config = makeConfig(3);
  const state = makeState(1);
  await loadBackground(page, config, state, [[card('new')]]);

  await page.evaluate(() => globalThis.__xhsStep());

  const result = await page.evaluate(() => ({
    state: globalThis.__state.state,
    queue: globalThis.__state.queue.length,
    calls: globalThis.__calls,
  }));
  expect(result.state).toBe('running');
  expect(result.queue).toBe(1);
  expect(result.calls).toContain('COLLECT_CARDS');
});
