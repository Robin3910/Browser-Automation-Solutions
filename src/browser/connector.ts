import type { BrowserContext, Page } from 'playwright';
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import type { AppConfig } from '../config';

export const HOME_URL = 'https://www.xiaohongshu.com/explore';

export interface BrowserSession {
  context: BrowserContext;
  page: Page;
  close(): Promise<void>;
}

/**
 * 浏览器接入（方案 5.1）：Playwright 持久化上下文，专属 profile，用户首次手动登录一次。
 * 启动参数只保留必要项，不添加任何指纹伪装参数。
 */
export async function openBrowser(config: AppConfig): Promise<BrowserSession> {
  const { userDataDir, headless } = config.browser;

  const resolvedDir = path.resolve(userDataDir);
  fs.mkdirSync(resolvedDir, { recursive: true });
  const context = await chromium.launchPersistentContext(resolvedDir, {
    headless,
    viewport: { width: 1280, height: 900 },
    locale: 'zh-CN',
  });
  const page = context.pages()[0] ?? (await context.newPage());
  return {
    context,
    page,
    close: async () => {
      await context.close();
    },
  };
}

/** 打开小红书信息流并等待页面框架就绪 */
export async function gotoFeed(page: Page, targetUrl: string = HOME_URL): Promise<void> {
  const needsNavigate = targetUrl !== HOME_URL || !page.url().includes('xiaohongshu.com');
  if (needsNavigate) {
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  }
  await page.waitForLoadState('domcontentloaded').catch(() => undefined);
  await page.waitForTimeout(1500);
}

/** 拦截就地弹窗/整页跳转等：导航后等待稳定 */
export async function waitNavigatedSettled(page: Page, timeoutMs = 8000): Promise<void> {
  await page.waitForLoadState('domcontentloaded', { timeout: timeoutMs }).catch(() => undefined);
  await page.waitForTimeout(800);
}
