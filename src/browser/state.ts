import type { Page } from 'playwright';
import type { PageState } from '../types';
import { SEL } from './selectors';

/**
 * 页面状态判定（方案 5.2 状态机的观测部分）。
 * 优先级：验证/异常 > 登录 > 详情/作者页 > 信息流 > unknown
 */
export async function detectPageState(page: Page): Promise<PageState> {
  const url = page.url();

  for (const selector of SEL.captchaHint) {
    if (await page.locator(selector).first().isVisible().catch(() => false)) return 'captcha';
  }
  for (const selector of SEL.restrictedHint) {
    if (await page.locator(selector).first().isVisible().catch(() => false)) return 'captcha';
  }
  for (const selector of SEL.loginModal) {
    if (await page.locator(selector).first().isVisible().catch(() => false)) return 'login';
  }
  if (url.includes('/login')) return 'login';

  const cardCount = await page
    .locator(SEL.card.join(', '))
    .count()
    .catch(() => 0);
  if (cardCount > 0) return 'feed';

  if (/^https?:\/\/[^/]+\/(explore|discovery\/item)\/[0-9a-zA-Z]+/.test(url)) return 'detail';
  if (url.includes('/user/profile/')) return 'author_page';

  return 'unknown';
}

export function assertAlwaysPageOk(state: PageState, onPause: (reason: string) => void): boolean {
  if (state === 'captcha') {
    onPause('出现验证/访问受限页面，请在浏览器中人工处理后恢复任务');
    return false;
  }
  if (state === 'login') {
    onPause('登录态失效，请在浏览器中手动登录后恢复任务');
    return false;
  }
  return true;
}
