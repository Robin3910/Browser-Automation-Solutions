import type { AppConfig } from '../config';
import { gotoFeed, openBrowser } from './connector';

/**
 * 首次登录流程（方案 5.1）：
 * 以持久化 profile 打开浏览器，用户手动完成登录后关闭窗口。
 * 工具自身不处理账号密码、不自动登录。
 */
export async function launchLoginSession(config: AppConfig): Promise<void> {
  console.log('即将打开浏览器，请手动完成小红书登录（工具不会读取或保存账号密码）。');
  console.log('登录完成后直接关闭浏览器窗口即可，登录态会保留在 profile 目录。');

  const session = await openBrowser({ ...config, browser: { ...config.browser, headless: false } });
  try {
    await gotoFeed(session.page);
    // 等待用户登录并关闭窗口；最多 10 分钟
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 10 * 60 * 1000);
      session.context.once('close', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  } finally {
    await session.close().catch(() => undefined);
  }
  console.log('登录流程结束。');
}
