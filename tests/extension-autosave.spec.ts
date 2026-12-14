import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const panelUrl = pathToFileURL(path.join(__dirname, '..', 'extension', 'public', 'panel.html')).href;
const panelBundle = path.resolve(__dirname, '..', 'dist-extension', 'panel.js');

function fullConfig(maxCards = 100) {
  return {
    browser: { mode: 'launch', userDataDir: '.profile', cdpUrl: 'http://127.0.0.1:9222', headless: false },
    task: {
      stage: 1, interestTopics: ['大黄', 'EA', '黄金', '外汇'], excludeKeywords: [],
      maxCardsPerSession: maxCards, scrollPauseMs: 2500, actionPauseMs: 3000,
      maxConsecutiveFailures: 3, enableExcludeFilter: false, blockedPostTypes: [],
      blockingRiskFlags: [], favoriteFolder: '默认收藏夹', maxEmptyScrolls: 4,
    },
    ai: {
      baseUrl: 'https://api.deepseek.com', model: 'deepseek-v4-flash', apiKey: '',
      apiKeyEnv: 'DEEPSEEK_API_KEY', timeoutMs: 30000, maxRetries: 2,
      sendTemperature: false, extraBody: {}, enableVision: false, autoComment: false,
    },
    thresholds: {
      minRelevance: 0.4, likeRelevance: 0.4, favoriteRelevance: 0.5,
      followRelevance: 0.7, minConfidence: 0.6,
    },
    actions: {
      like: { enabled: true, dailyLimit: 30, cooldownMs: 60000 },
      favorite: { enabled: true, dailyLimit: 20, cooldownMs: 60000 },
      follow: { enabled: false, dailyLimit: 10, cooldownMs: 120000 },
    },
    server: { port: 8787 },
    dirs: { artifacts: 'artifacts', database: 'data/xhs.db' },
  };
}

async function loadPanel(page) {
  await page.addInitScript(() => {
    window.__sent = [];
    window.__config = null;
    window.chrome = {
      runtime: {
        sendMessage: async (msg) => {
          window.__sent.push(msg);
          if (msg.type === 'GET_CONFIG') return window.__config;
          if (msg.type === 'SET_CONFIG') {
            const patch = msg.config;
            window.__config = {
              ...window.__config,
              browser: { ...window.__config.browser, ...(patch.browser ?? {}) },
              task: { ...window.__config.task, ...(patch.task ?? {}) },
              ai: { ...window.__config.ai, ...(patch.ai ?? {}) },
              actions: {
                like: { ...window.__config.actions.like, ...(patch.actions?.like ?? {}) },
                favorite: { ...window.__config.actions.favorite, ...(patch.actions?.favorite ?? {}) },
                follow: { ...window.__config.actions.follow, ...(patch.actions?.follow ?? {}) },
              },
            };
            return { ok: true, config: window.__config };
          }
          if (msg.type === 'LIST_DRAFTS') return { drafts: [] };
          if (msg.type === 'GET_STATUS') return { state: 'idle', summary: {}, events: [], tabActive: true };
          return { ok: true };
        },
      },
    };
  });
  await page.goto(panelUrl);
  await page.evaluate((cfg) => { window.__config = cfg; }, fullConfig());
  await page.addScriptTag({ path: panelBundle });
  await page.waitForFunction(() => (document.getElementById('maxCards') as HTMLInputElement)?.value === '100');
  await page.evaluate(() => { window.__sent = []; });
}

test('修改扫描卡片数后无需点击按钮即自动保存', async ({ page }) => {
  await loadPanel(page);

  await page.locator('#maxCards').fill('7');
  await page.locator('#maxCards').dispatchEvent('change');

  await page.waitForFunction(() => window.__sent.some((m) => m.type === 'SET_CONFIG' && m.config.task.maxCardsPerSession === 7));
  const hint = await page.locator('#saveHint').textContent();
  expect(hint).toContain('已自动保存');
  const hasButton = await page.locator('#saveConfig').count();
  expect(hasButton).toBe(0);
});

test('修改阶段和勾选开关后立即保存', async ({ page }) => {
  await loadPanel(page);

  await page.locator('#stage').selectOption('3');
  await page.locator('#enableFollow').check();

  await page.waitForFunction(() => {
    const saves = window.__sent.filter((m) => m.type === 'SET_CONFIG');
    return saves.some((m) => m.config.task.stage === 3) && saves.some((m) => m.config.actions.follow.enabled === true);
  });
});

test('卡片间隔可配置并自动保存', async ({ page }) => {
  await loadPanel(page);
  await page.waitForFunction(() => (document.getElementById('actionPauseMs') as HTMLInputElement)?.value === '3000');

  await page.locator('#actionPauseMs').fill('5000');
  await page.locator('#actionPauseMs').dispatchEvent('change');

  await page.waitForFunction(() => window.__sent.some((m) => m.type === 'SET_CONFIG' && m.config.task.actionPauseMs === 5000));
});
