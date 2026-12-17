import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const panelUrl = pathToFileURL(path.join(__dirname, '..', 'extension', 'public', 'panel.html')).href;
const panelBundle = path.resolve(__dirname, '..', 'dist-extension', 'panel.js');

function fullConfig(maxCards = 100) {
  return {
    browser: { userDataDir: '.profile', headless: false },
    task: {
      stage: 1, interestTopics: ['大黄', 'EA', '黄金', '外汇'], excludeKeywords: [],
      maxCardsPerSession: 30, scrollPauseMs: 2500, actionPauseMs: 3000,
      maxConsecutiveFailures: 3, skipOnFailure: false, enableExcludeFilter: false, blockedPostTypes: [],
      blockingRiskFlags: [], favoriteFolder: '默认收藏夹', maxEmptyScrolls: 4,
    },
    ai: {
      baseUrl: 'https://api.deepseek.com', model: 'deepseek-v4-flash', apiKey: '',
      apiKeyEnv: 'DEEPSEEK_API_KEY', timeoutMs: 30000, maxRetries: 2,
      sendTemperature: false, extraBody: {}, enableVision: false, autoComment: false, draftMaxLength: 20,
    },
    thresholds: {
      like: 0.5, favorite: 0.7, follow: 0.5, draftComment: 0.5,
    },
    actions: {
      like: { enabled: true, dailyLimit: 9999, cooldownMs: 60000 },
      favorite: { enabled: true, dailyLimit: 9999, cooldownMs: 60000 },
      follow: { enabled: false, dailyLimit: 9999, cooldownMs: 120000 },
      comment: { dailyLimit: 9999 },
    },
    server: { port: 8787 },
    dirs: { artifacts: 'artifacts', database: 'data/xhs.db' },
    reporting: {
      endpoint: '', token: '', tokenEnv: 'ADMIN_REPORT_TOKEN', accountId: 'acc-01',
      accountLabel: '', deviceName: '', timeoutMs: 10000, outboxFile: 'report-outbox.json',
    },
    notify: { enabled: true, webhookUrl: '', onFinished: true, onPaused: true },
  };
}

async function loadPanel(page, { openSettings = true } = {}) {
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
              thresholds: { ...window.__config.thresholds, ...(patch.thresholds ?? {}) },
              actions: {
                like: { ...window.__config.actions.like, ...(patch.actions?.like ?? {}) },
                favorite: { ...window.__config.actions.favorite, ...(patch.actions?.favorite ?? {}) },
                follow: { ...window.__config.actions.follow, ...(patch.actions?.follow ?? {}) },
                comment: { ...window.__config.actions.comment, ...(patch.actions?.comment ?? {}) },
              },
              reporting: { ...(window.__config.reporting ?? {}), ...(patch.reporting ?? {}) },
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
  await page.waitForFunction(() => (document.getElementById('maxCards') as HTMLInputElement)?.value === '30');
  // 配置项现在位于隐藏的设置抽屉中，交互前需先打开（抽屉开合用例除外）
  if (openSettings) await page.locator('#openSettings').click();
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

test('出错跳过开关默认关闭，可开启并自动保存', async ({ page }) => {
  await loadPanel(page);
  await page.waitForFunction(() => document.getElementById('skipOnFailure') !== null);

  // 默认关闭：配置里 skipOnFailure 缺省为 false
  expect(await page.locator('#skipOnFailure').isChecked()).toBe(false);

  await page.locator('#skipOnFailure').check();
  await page.waitForFunction(() => window.__sent.some((m) => m.type === 'SET_CONFIG' && m.config.task.skipOnFailure === true));
});

test('每日上限与相关性阈值可配置并自动保存', async ({ page }) => {
  await loadPanel(page);
  await page.waitForFunction(() => (document.getElementById('likeLimit') as HTMLInputElement)?.value === '9999');

  await page.locator('#likeLimit').fill('12');
  await page.locator('#likeLimit').dispatchEvent('change');
  await page.locator('#commentLimit').fill('5');
  await page.locator('#commentLimit').dispatchEvent('change');
  await page.locator('#thresholdFollow').fill('0.15');
  await page.locator('#thresholdFollow').dispatchEvent('change');
  await page.locator('#thresholdDraftComment').fill('0.6');
  await page.locator('#thresholdDraftComment').dispatchEvent('change');

  await page.waitForFunction(() => {
    const saves = window.__sent.filter((m) => m.type === 'SET_CONFIG');
    return saves.some((m) => m.config.actions?.like?.dailyLimit === 12)
      && saves.some((m) => m.config.actions?.comment?.dailyLimit === 5)
      && saves.some((m) => m.config.thresholds?.follow === 0.15)
      && saves.some((m) => m.config.thresholds?.draftComment === 0.6);
  });
});

test('评论草稿默认折叠，草稿最大字数可配置并保存', async ({ page }) => {
  await loadPanel(page);
  await page.waitForFunction(() => (document.getElementById('draftMaxLength') as HTMLInputElement)?.value === '20');

  const details = page.locator('#draftsCard');
  expect(await details.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);

  await page.locator('#draftMaxLength').fill('30');
  await page.locator('#draftMaxLength').dispatchEvent('change');
  await page.waitForFunction(() => window.__sent.some((m) => m.type === 'SET_CONFIG' && m.config.ai?.draftMaxLength === 30));
});

test('齿轮打开设置抽屉，Esc 关闭', async ({ page }) => {
  await loadPanel(page, { openSettings: false });
  const overlay = page.locator('#settingsOverlay');
  await expect(overlay).toBeHidden();

  await page.locator('#openSettings').click();
  await expect(overlay).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(overlay).toBeHidden();
});

test('实时日志位于任务控制下方、本次运行上方', async ({ page }) => {
  await loadPanel(page);
  const order = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.wrap > .card'));
    return cards.map((c) => c.querySelector('h2')?.textContent?.trim() ?? '');
  });
  expect(order.slice(0, 4)).toEqual(['任务控制', '实时日志', '本次运行', '历史累计']);
});
