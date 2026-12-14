import type { Locator, Page } from 'playwright';
import type { AppConfig } from '../config';
import type { ActionResult, ActionType } from '../types';
import { SEL } from './selectors';

/**
 * 动作执行（方案 5.4）：
 * 确认页面状态 → 语义定位控件 → 读取当前状态 → 真实鼠标点击一次
 * → 等待状态变化（有限时长） → 记录结果；无法确认则标记 unknown，不自动重试。
 */

async function isActive(locator: Locator): Promise<boolean> {
  const ariaPressed = await locator.getAttribute('aria-pressed').catch(() => null);
  if (ariaPressed === 'true') return true;
  const dataActive = await locator.getAttribute('data-active').catch(() => null);
  if (dataActive === 'true') return true;
  const cls = (await locator.getAttribute('class').catch(() => null)) ?? '';
  if (/(^|\s)(active|liked|collected)(\s|$)/.test(cls)) return true;
  const text = await locator.innerText().catch(() => '');
  if (/已(点赞|收藏|关注)/.test(text)) return true;
  return false;
}

async function locate(page: Page, selectors: readonly string[]): Promise<Locator | null> {
  for (const selector of selectors) {
    const loc = page.locator(selector).first();
    const visible = await loc.isVisible().catch(() => false);
    if (visible) return loc;
  }
  return null;
}

/** 等待按钮状态变为激活（如 aria-pressed / class 变化 / Toast），最多 timeoutMs */
async function waitActivated(locator: Locator, timeouts: number[]): Promise<boolean> {
  for (const ms of timeouts) {
    const start = Date.now();
    while (Date.now() - start < ms) {
      if (await isActive(locator)) return true;
      await locator.page().waitForTimeout(200);
    }
  }
  return false;
}

function cleanHref(href: string | null): string | null {
  return href ? href.replace(/[?#].*$/, '') : null;
}

export class ActionExecutor {
  constructor(
    private readonly page: Page,
    private readonly config: AppConfig,
    private readonly onLog: (message: string, data?: Record<string, unknown>) => void,
  ) {}

  async like(cardRoot: Locator | null): Promise<ActionResult> {
    return this.toggleAction('like', cardRoot, SEL.likeButton);
  }

  async favorite(cardRoot: Locator | null): Promise<ActionResult> {
    return this.toggleAction('favorite', cardRoot, SEL.favoriteButton);
  }

  private async toggleAction(
    action: ActionType,
    cardRoot: Locator | null,
    selectors: readonly string[],
  ): Promise<ActionResult> {
    const root = cardRoot ?? this.page;
    let button: Locator | null = null;
    for (const selector of selectors) {
      const loc = root.locator(selector).first();
      if ((await loc.count().catch(() => 0)) > 0 && (await loc.isVisible().catch(() => false))) {
        button = loc;
        break;
      }
    }
    if (!button) {
      return {
        action,
        outcome: 'failed',
        stateBefore: null,
        stateAfter: null,
        failureReason: '未找到目标控件，页面结构可能已变化',
      };
    }

    const before = await isActive(button);
    if (before) {
      return { action, outcome: 'already', stateBefore: 'active', stateAfter: 'active' };
    }

    // 真实鼠标点击一次
    await button.click({ timeout: 5000 });
    this.onLog(`已点击 ${action}，等待状态确认`, { action });

    const confirmed = await waitActivated(button, [2000, 2000, 3000]);
    if (confirmed) {
      return { action, outcome: 'confirmed', stateBefore: 'inactive', stateAfter: 'active' };
    }

    // 收藏可能弹出收藏夹选择框，视为已生效但需确认选择
    if (action === 'favorite') {
      const dialog = await locate(this.page, SEL.favoriteDialog);
      if (dialog) {
        return { action, outcome: 'unknown', stateBefore: 'inactive', stateAfter: 'dialog_open', failureReason: '出现收藏夹弹窗，无法确认收藏结果' };
      }
    }

    return {
      action,
      outcome: 'unknown',
      stateBefore: 'inactive',
      stateAfter: 'unchanged',
      failureReason: '点击后未观察到状态变化',
    };
  }

  /**
   * 关注：从帖子详情进入作者主页 → 校验昵称一致 → 点击关注。
   * 必须由调用方提供期望的作者昵称与主页昵称匹配后再调用本方法。
   */
  async followOnAuthorPage(expectedAuthorName: string): Promise<ActionResult> {
    const followBtn = await locate(this.page, SEL.followButton);
    if (!followBtn) {
      const alreadyFollowing = await locate(this.page, SEL.unfollowIndicators);
      if (alreadyFollowing) {
        return { action: 'follow', outcome: 'already', stateBefore: 'active', stateAfter: 'active' };
      }
      return {
        action: 'follow',
        outcome: 'failed',
        stateBefore: null,
        stateAfter: null,
        failureReason: '作者主页未找到关注按钮',
      };
    }

    // 校验主页昵称（防止同名误关）
    const pageName = await this.page
      .locator('.user-info .user-name, [data-xhs-profile-name]')
      .first()
      .innerText()
      .catch(() => '');
    if (pageName && !pageName.includes(expectedAuthorName.slice(0, 12))) {
      return {
        action: 'follow',
        outcome: 'failed',
        stateBefore: null,
        stateAfter: null,
        failureReason: `主页昵称「${pageName}」与目标作者「${expectedAuthorName}」不一致`,
      };
    }

    const buttonText = await followBtn.innerText().catch(() => '');
    if (/已关注/.test(buttonText) || (await isActive(followBtn))) {
      return { action: 'follow', outcome: 'already', stateBefore: 'active', stateAfter: 'active' };
    }

    await followBtn.click({ timeout: 5000 });
    this.onLog('已点击关注，等待状态确认', { action: 'follow' });

    const confirmed = await waitActivated(followBtn, [2000, 3000]);
    if (confirmed || /已关注/.test(await followBtn.innerText().catch(() => ''))) {
      return { action: 'follow', outcome: 'confirmed', stateBefore: 'inactive', stateAfter: 'active' };
    }
    return {
      action: 'follow',
      outcome: 'unknown',
      stateBefore: 'inactive',
      stateAfter: 'unchanged',
      failureReason: '点击后未观察到关注状态变化',
    };
  }

  /** 在收藏弹窗中选择用户预设的收藏夹；结构不匹配返回 false 由上层暂停 */
  async selectFavoriteFolder(): Promise<boolean> {
    const dialog = await locate(this.page, SEL.favoriteDialog);
    if (!dialog) return false;
    const folderName = this.config.task.favoriteFolder;

    for (const selector of SEL.favoriteFolderItem) {
      const items = dialog.locator(selector);
      const count = await items.count().catch(() => 0);
      for (let i = 0; i < count; i += 1) {
        const item = items.nth(i);
        const text = await item.innerText().catch(() => '');
        if (text.includes(folderName)) {
          await item.click({ timeout: 5000 }).catch(() => undefined);
          this.onLog(`已选择收藏夹「${folderName}」`);
          return true;
        }
      }
    }
    return false;
  }

  /** 详情页导航到作者主页 */
  async gotoAuthorPage(): Promise<boolean> {
    const authorLink = await locate(this.page, [
      '.author-wrapper .author .name',
      '.author-wrapper a',
      '[data-xhs-author-link]',
    ]);
    if (!authorLink) return false;
    await authorLink.click({ timeout: 5000 }).catch(() => undefined);
    await this.page.waitForLoadState('domcontentloaded').catch(() => undefined);
    await this.page.waitForTimeout(1500);
    if (!this.page.url().includes('/user/profile/')) {
      // SPA 弹层形式：检查昵称头是否出现
      const profileName = await locate(this.page, ['.user-info .user-name', '[data-xhs-profile-name]']);
      if (!profileName) return false;
    }
    return true;
  }

  /** 从详情/作者页返回信息流 */
  async backToFeed(): Promise<void> {
    if (!/\/explore$/.test(this.page.url().replace(/\/$/, ''))) {
      await this.page.goBack({ timeout: 10_000 }).catch(async () => {
        await this.page.keyboard.press('Escape').catch(() => undefined);
      });
      await this.page.waitForTimeout(1200);
    }
  }

  /** 判断当前页作者是否与目标一致（用于关注前校验链接） */
  async currentAuthorHref(): Promise<string | null> {
    const link = await locate(this.page, ['.author-wrapper a', '[data-xhs-author-link]']);
    if (!link) return null;
    return cleanHref(await link.getAttribute('href').catch(() => null));
  }
}
