/**
 * 页面元素定位（方案 5.4：语义定位优先）。
 *
 * 小红书 Web 为 SPA，类名是构建产物哈希，随版本变化，因此：
 * - 每个目标收集多个候选选择器（aria-label / 文本 / 稳定 class 组合）
 * - 定位失败返回 null，由上层进入暂停，而不是猜测点击
 * - 本地桩页面（tests/stubs）使用 data-* 属性，选择器同样覆盖
 */
export const SEL = {
  feedContainer: ['#feed', '[data-xhs-feed]'],
  card: ['section.note-item', '[data-xhs-card]'],
  cardTitle: ['.footer .title span', '.footer .title', '[data-xhs-title]'],
  cardAuthor: ['.footer .author .name', '[data-xhs-author]'],
  cardAuthorLink: ['.footer .author a', '[data-xhs-author-link]'],
  cardExcerpt: ['.footer .desc', '[data-xhs-excerpt]'],
  cardLink: ['a.cover', 'a[href*="/explore/"]', '[data-xhs-note-link]'],
  cardTags: ['.footer .bottom .tag', '[data-xhs-tag]'],
  cardCover: ['a.cover img', '.cover img', 'img[src*="xhscdn"]', '[data-xhs-cover]'],

  // 详情页互动栏（按 example.html 真实结构）
  detailInteract: ['.interact-container .buttons.engage-bar-style'],
  likeButton: [
    '.left .like-wrapper',
    '.interact-container .buttons .left .like-wrapper',
    '#note-page-like-wrapper',
    '[data-xhs-like]',
    // 兜底：信息流卡片内联点赞（桩页面/旧版 XHS）
    '.like-wrapper',
  ],
  favoriteButton: [
    '.left .collect-wrapper',
    '.interact-container .buttons .left .collect-wrapper',
    '#note-page-collect-board-guide',
    '[data-xhs-favorite]',
    // 兜底：信息流卡片内联收藏（桩页面/旧版 XHS）
    '.collect-wrapper',
  ],
  /** 详情页直接关注（无需进作者主页） */
  followButton: [
    '.note-detail-follow-btn button.follow-button',
    'button.reds-button-new.follow-button',
    'button.follow-button:not(.followed)',
    '.info .user-btns button.follow-button',
    '[data-xhs-follow]',
  ],
  unfollowIndicators: ['text=已关注', '[data-xhs-following="true"]'],

  favoriteDialog: ['.d-popover', '.collect-menu', '.favorite-folder-dialog', '[data-xhs-favorite-dialog]'],
  /** 相对弹窗内部的选择器 */
  favoriteFolderItem: ['.item', '.folder-item', '[data-xhs-favorite-folder]', 'li', 'div[role="menuitem"]'],

  // 详情页评论区（按 example.html 真实结构）
  commentTrigger: ['.comment-container .inner', 'text=说点什么'],
  commentInput: [
    '#content-textarea',
    '.engage-bar .input-box [contenteditable="true"]',
    '.engage-bar .content-edit [contenteditable="true"]',
    '.interact-container [contenteditable="true"]',
    '.interact-container .content-input',
    '[data-xhs-comment-input]',
  ],
  commentSendButton: [
    '.engage-bar .right-btn-area button.btn.submit',
    '.interact-container .right-btn-area button.btn.submit',
    '[data-xhs-comment-send]',
  ],
  // 详情页弹窗（信息流内打开，URL 可能不变）
  detailContainer: ['.interact-container .buttons.engage-bar-style', '.note-detail-follow-btn'],
  detailCloseButton: ['.close-circle .close', '.close-box', '[data-xhs-note-close]', '.close-circle'],
  commentList: ['.comments-el .comments-container'],

  loginModal: ['.login-container', '[data-xhs-login]'],
  captchaHint: ['text=请完成安全验证', 'text=滑动验证', '[data-xhs-captcha]', 'iframe[src*="captcha"]'],
  restrictedHint: ['text=访问频繁', 'text=访问受限', 'text=检测到异常'],
} as const;

/** 在候选选择器中找到第一个存在的元素 */
export async function firstVisible(scope: {
  locator(selector: string): import('playwright').Locator;
}, selectors: readonly string[]): Promise<import('playwright').Locator | null> {
  for (const selector of selectors) {
    const locator = scope.locator(selector).first();
    const visible = await locator.isVisible().catch(() => false);
    if (visible) return locator;
  }
  return null;
}
