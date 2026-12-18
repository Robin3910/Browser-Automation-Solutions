/**
 * Content Script：在小红书页面内运行。
 * 采集与执行逻辑基于 src/browser/selectors.ts / feed.ts / actions.ts 的选择器协议，
 * 但用原生 DOM API 实现（不依赖 Playwright）。
 */
import { SEL } from '../../../src/browser/selectors';
import { truncate } from '../shared/utils-browser';
import type { FeedCard, PageState } from '../../../src/types';
import type { ActionResponse, CollectCardsResponse } from '../shared/messages';

function firstVisible<T extends Element = Element>(root: ParentNode, selectors: readonly string[]): T | null {
  for (const selector of selectors) {
    if (selector.startsWith('text=')) {
      // Playwright 文本伪选择器在原生 DOM 中不可用：用文本包含匹配代替
      const needle = selector.slice(5);
      const all = Array.from(root.querySelectorAll<T>('*'));
      const hit = all.find((el) => el.children.length === 0 && (el.textContent ?? '').includes(needle) && isVisible(el));
      if (hit) return hit;
      continue;
    }
    try {
      const el = root.querySelector<T>(selector);
      if (el && isVisible(el)) return el;
    } catch {
      // 忽略无效选择器（小红书 DOM 版本差异）
    }
  }
  return null;
}

/** 只做 CSS 合法选择器的判断，跳过 Playwright 伪选择器 */
function anyPresent(selectors: readonly string[]): boolean {
  return selectors.some((selector) => {
    if (selector.startsWith('text=') || selector.startsWith('a[href*=')) return false;
    try { return Boolean(document.querySelector(selector)); } catch { return false; }
  });
}

function isVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
}

function textOf(el: Element | null): string {
  return el ? truncate((el.textContent ?? '').replace(/\s+/g, ' ').trim(), 400) : '';
}

/**
 * 检测当前页面状态（与 src/browser/state.ts 对齐）。
 *
 * 小红书信息流点击卡片后是 SPA 弹窗（URL 不变或变为 /explore/<id>），
 * 详情互动栏 .interact-container 与关闭按钮 .close-circle 出现在 DOM 中。
 */
export function detectState(): PageState {
  if (firstVisible(document, [...SEL.captchaHint, ...SEL.restrictedHint])) return 'captcha';
  if (firstVisible(document, SEL.loginModal)) return 'login';
  if (location.pathname.includes('/login')) return 'login';

  // 详情页弹窗：互动栏 + 关闭按钮同时出现（优先于 feed，因为弹窗覆盖在信息流之上）
  const hasDetailBar = firstVisible(document, ['.interact-container .buttons.engage-bar-style']);
  const hasDetailClose = firstVisible(document, ['.close-circle', '.close-box']);
  if (hasDetailBar || (hasDetailClose && anyPresent(['.note-detail-follow-btn']))) return 'detail';

  if (anyPresent(SEL.card)) return 'feed';
  if (/^\/(explore|discovery\/item)\/[0-9a-zA-Z]+/.test(location.pathname)) return 'detail';
  if (location.pathname.includes('/user/profile/')) return 'author_page';
  return 'unknown';
}

/** 等待弹窗详情页出现（点击卡片后异步渲染），超时返回 false */
async function waitForDetailModal(timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (firstVisible(document, ['.interact-container .buttons.engage-bar-style'])) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

/** 解析单张卡片（与 src/browser/feed.ts parseCard 对应） */
export function parseFeedCard(card: Element, index: number): FeedCard | null {
  const title = textOf(card.querySelector(SEL.cardTitle.join(', ')));
  const excerpt = textOf(card.querySelector(SEL.cardExcerpt.join(', ')));
  if (!title && !excerpt) return null;

  const authorName = textOf(card.querySelector(SEL.cardAuthor.join(', ')));
  const noteHref = card.querySelector<HTMLAnchorElement>(SEL.cardLink.join(', '))?.getAttribute('href') ?? null;
  const authorHref = card.querySelector<HTMLAnchorElement>(SEL.cardAuthorLink.join(', '))?.getAttribute('href') ?? null;
  const coverEl = firstVisible<HTMLImageElement>(card, SEL.cardCover);
  const coverUrl = (coverEl?.getAttribute('src') ?? coverEl?.getAttribute('data-src')) || null;

  const hashtags: string[] = [];
  for (const selector of SEL.cardTags) {
    const tags = Array.from(card.querySelectorAll(selector)).slice(0, 10);
    if (tags.length) {
      hashtags.push(...tags.map((t) => textOf(t).replace(/^#/, '')).filter(Boolean));
      break;
    }
  }

  return {
    index,
    noteHref,
    noteId: extractNoteId(noteHref ?? '') ?? card.getAttribute('data-note-id'),
    title: truncate(title, 120),
    excerpt: truncate(excerpt, 400),
    authorName: truncate(authorName, 40),
    authorHref,
    hashtags: hashtags.slice(0, 8),
    coverUrl,
  };
}

/** 采集当前 DOM 中全部卡片 */
export function collectCards(): CollectCardsResponse {
  const pageState = detectState();
  const container = firstVisible(document, SEL.feedContainer) ?? document;
  const nodes = Array.from(container.querySelectorAll(SEL.card.join(', ')));
  const cards: FeedCard[] = [];
  let failedParses = 0;
  nodes.forEach((node, i) => {
    const card = parseFeedCard(node, i);
    if (card) cards.push(card);
    else failedParses += 1;
  });
  return { cards, failedParses, totalCards: nodes.length, pageState };
}

/** 一屏一停的滚动 */
export function scrollOnce(pauseMs: number): Promise<void> {
  window.scrollBy({ top: Math.min(window.innerHeight * 0.9, 900), behavior: 'smooth' });
  return new Promise((resolve) => setTimeout(resolve, Math.max(300, pauseMs)));
}

/** 回到信息流顶部（持续模式重新浏览用） */
export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** 找到卡片元素（按标题与作者），用于动作前重新定位 */
function locateCard(title: string, authorName: string): Element | null {
  const cards = Array.from(document.querySelectorAll(SEL.card.join(', ')));
  return cards.find((card) => {
    const t = textOf(card.querySelector(SEL.cardTitle.join(', ')));
    const a = textOf(card.querySelector(SEL.cardAuthor.join(', ')));
    return t.includes(title.slice(0, 20)) && (!authorName || a.includes(authorName.slice(0, 10)));
  }) ?? null;
}

/**
 * 打开详情前记录的信息流地址。
 * 关闭详情时若无法回到信息流，用它做确定性兜底，而不是依赖 history.back()。
 */
let feedLocation: { href: string; title: string } | null = null;

/**
 * 打开帖子详情弹窗（模拟用户点击信息流卡片的 cover 链接）。
 * 关键：绝不能 location.href 整页跳转——XHS 信息流是 SPA，整页跳转会丢失滚动位置、
 * 可能被风控拦截，且不是用户看到的弹窗结构。
 */
export async function openNote(title: string, href: string | null): Promise<{ ok: boolean; reason?: string; opened?: boolean }> {
  if (firstVisible(document, ['.interact-container .buttons.engage-bar-style'])) {
    return { ok: true, opened: false }; // 已打开，无需重复触发
  }
  // 记录信息流地址（关闭详情时兜底返回，绝不 history.back 退到消息页等历史页面）
  if (location.pathname.startsWith('/explore') || location.pathname === '/') {
    feedLocation = { href: location.href, title };
  }

  // 优先按 href 中的 note-id 定位（最可靠），其次按标题，最后按 href 匹配链接
  const cards = Array.from(document.querySelectorAll<HTMLElement>(SEL.card.join(', ')));
  let card: HTMLElement | null = null;
  if (href) {
    const noteId = extractNoteId(href);
    if (noteId) {
      card = cards.find((c) => c.getAttribute('data-note-id') === noteId) ?? null;
      if (!card) {
        card = cards.find((c) => c.querySelector<HTMLAnchorElement>(SEL.cardLink.join(', '))?.getAttribute('href')?.includes(noteId) ?? false) ?? null;
      }
    }
  }
  card = card ?? locateCard(title, '') ?? null;
  if (!card) {
    return { ok: false, reason: `信息流中未找到卡片：${title.slice(0, 20)}` };
  }

  // 点击卡片封面链接：SPA 路由会打开弹窗，不触发整页导航
  const link = firstVisible<HTMLAnchorElement>(card, SEL.cardLink) ?? card.querySelector<HTMLAnchorElement>('a.cover');
  const target = link ?? (card.querySelector('a[href*="/explore/"]') as HTMLAnchorElement | null);
  if (target) {
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, button: 0 }));
  } else {
    // 无链接时点击卡片本身（Vue 组件通常监听 section/文章容器点击）
    card.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, button: 0 }));
  }

  // 等待弹窗渲染
  const appeared = await waitForDetailModal(6000);
  if (!appeared) {
    // 兜底：如果确实发生了整页跳转，detail 状态检测会接管
    if (detectState() === 'detail') return { ok: true };
    return { ok: false, reason: '点击卡片后未出现详情弹窗（可能被登录或验证拦截）' };
  }
  return { ok: true };
}

function extractNoteId(href: string): string | null {
  const m = href.match(/\/explore\/([0-9a-zA-Z]+)/);
  return m?.[1] ?? null;
}

/**
 * 关闭详情弹窗并返回信息流。
 *
 * 绝不使用 history.back()：反复执行任务时它会一层层剥离浏览历史，
 * 最终退到「消息」页等与任务无关的页面（这正是互动任务跑着跑着跑到消息页的原因）。
 * 策略：点关闭按钮 → 轮询确认已回到信息流；未确认时用记录的地址 location.replace 兜底。
 */
export async function closeNote(): Promise<boolean> {
  const current = detectState();
  if (current === 'feed') return true;
  if (current !== 'detail' && current !== 'author_page') {
    // 不在详情/信息流（例如被导航到了消息页、通知页）：不做任何点击，直接确定性回到信息流
    location.replace(feedLocation?.href ?? 'https://www.xiaohongshu.com/explore');
    return false;
  }

  const closeBtn = firstVisible(document, SEL.detailCloseButton);
  if (current === 'detail' && closeBtn) {
    closeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, button: 0 }));
  } else {
    // 兜底 1：按 ESC（XHS 弹窗通常监听 Escape）
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
  }

  // 轮询确认弹窗真正关闭（XHS 关闭有动画，URL 也可能仍停留在 /explore/<id>）
  const start = Date.now();
  while (Date.now() - start < 3000) {
    if (detectState() === 'feed') return true;
    await new Promise((r) => setTimeout(r, 150));
  }

  // 兜底 2：确定性回到信息流（replace 不新增历史记录，也不会退到消息页）
  location.replace(feedLocation?.href ?? 'https://www.xiaohongshu.com/explore');
  return false;
}

function isActive(el: Element, action?: 'like' | 'favorite'): boolean {
  const ariaPressed = el.getAttribute('aria-pressed');
  if (ariaPressed === 'true') return true;
  if (el.getAttribute('data-active') === 'true') return true;
  if (el.getAttribute('aria-checked') === 'true') return true;
  if (el.getAttribute('data-state') === 'active' || el.getAttribute('data-state') === 'liked') return true;

  // 小红书 like-wrapper 无论是否点赞都带 like-active，必须以 <use> 的图标引用为准：
  // 未点赞 #like_b，已点赞 #liked。
  if (action === 'like') {
    const use = el.querySelector?.('use');
    const ref = (use?.getAttribute('href') ?? use?.getAttribute('xlink:href') ?? '').toLowerCase();
    if (ref.includes('liked') || ref.includes('like_fill') || ref.includes('like-filled')) return true;
    if (ref.includes('like')) return false;
  }

  // 小红书新版 collect-wrapper 通常不改 class，而是把 <use> 从 #collect 变成 #collected。
  if (action === 'favorite') {
    const use = el.querySelector?.('use');
    const ref = (use?.getAttribute('href') ?? use?.getAttribute('xlink:href') ?? '').toLowerCase();
    if (ref.includes('collected') || ref.includes('collect_fill') || ref.includes('collect-filled')) return true;
    if (ref.includes('collect')) return false;
  }

  const cls = el.className?.toString() ?? '';
  // 其他结构（桩页面/旧版）仍用 active/collected 等 class 判断
  if (/(active|liked|collected|is-active|is-liked|selected|checked)/i.test(cls)) return true;
  const text = el.textContent ?? '';
  if (/已(点赞|收藏|关注)/.test(text)) return true;
  const parent = el.parentElement;
  if (parent) {
    const pcls = parent.className?.toString() ?? '';
    if (/(active|liked|collected|is-active|is-liked|selected|checked)/i.test(pcls)) return true;
    if (parent.getAttribute('aria-pressed') === 'true' || parent.getAttribute('data-active') === 'true') return true;
  }
  return false;
}

function describeEl(el: Element | null): string {
  if (!el) return 'null';
  const cls = el.className?.toString().slice(0, 60) ?? '';
  return `${el.tagName.toLowerCase()}[class="${cls}" aria-pressed=${el.getAttribute('aria-pressed')} data-active=${el.getAttribute('data-active')}]`;
}

async function waitForState(el: Element, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (isActive(el)) return true;
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

/**
 * 统一动作流水线：重新定位 → 语义按钮查找 → 读状态 → 点击一次 → 等待状态变化。
 * 不自动重试；无法确认返回 unknown。
 */
export async function executeAction(action: 'like' | 'favorite', title: string, authorName: string): Promise<ActionResponse> {
  // 关键：信息流卡片也有 .like-wrapper（16px），必须限定在详情互动栏内，否则会误点卡片
  const detailBar = firstVisible(document, ['.interact-container .buttons.engage-bar-style']);
  const root: ParentNode = detailBar ?? locateCard(title, authorName) ?? document;
  const isDetail = Boolean(detailBar);

  const selectors = action === 'like' ? SEL.likeButton : SEL.favoriteButton;
  let button: Element | null = null;
  let matchedSelector = '';
  for (const selector of selectors) {
    const candidate = root.querySelector(selector);
    if (candidate && isVisible(candidate)) { button = candidate; matchedSelector = selector; break; }
  }
  if (!button) return {
    outcome: 'failed', stateBefore: null, stateAfter: null,
    failureReason: '未找到目标控件，页面结构可能已变化',
    diag: `模式=${isDetail ? '详情页' : '信息流卡'} 尝试选择器=${selectors.join(' | ')}`,
  };

  const before = isActive(button, action) ? 'active' : 'inactive';
  if (before === 'active') return { outcome: 'already', stateBefore: 'active', stateAfter: 'active', diag: `选择器=${matchedSelector} 元素=${describeEl(button)}` };

  // 真实 MouseEvent：Vue 组件监听 click，dispatchEvent 与 .click() 二选一避免重复切换
  button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));

  // 状态确认：重新查询元素（Vue 可能替换 DOM 节点，旧引用不会更新）
  let confirmed = false;
  const start = Date.now();
  while (Date.now() - start < 5000) {
    const fresh = root.querySelector(matchedSelector) ?? button;
    if (isActive(fresh, action)) { confirmed = true; break; }
    await new Promise((r) => setTimeout(r, 200));
  }
  const afterEl = root.querySelector(matchedSelector) ?? button;
  const diag = `选择器=${matchedSelector} 点击前=${describeEl(button)} 点击后=${describeEl(afterEl)} 卡片标题=${title.slice(0,30)}`;
  if (confirmed) return { outcome: 'confirmed', stateBefore: 'inactive', stateAfter: 'active', diag };
  return { outcome: 'unknown', stateBefore: 'inactive', stateAfter: 'unchanged', failureReason: '点击后未观察到状态变化', diag };
}

/** 关注：优先在详情页直接关注，其次在作者主页校验昵称后点击 */
export async function executeFollow(expectedName: string): Promise<ActionResponse> {
  // 作者主页有独立的 follow-button，必须优先按路径区分，避免详情弹窗里的作者信息造成误判。
  const hasDetail = !!document.querySelector('.interact-container .buttons.engage-bar-style, .engage-bar .buttons.engage-bar-style');
  const isAuthorPage = location.pathname.includes('/user/profile/')
    || (!hasDetail && !!firstVisible(document, ['.user-info .user-name', '[data-xhs-profile-name]']));
  if (isAuthorPage) {
    const nameEl = firstVisible(document, ['.user-info .user-name', '[data-xhs-profile-name]']);
    const name = textOf(nameEl);
    if (name && !name.includes(expectedName.slice(0, 12))) {
      return { outcome: 'failed', stateBefore: null, stateAfter: null, failureReason: `昵称不一致：${name}` };
    }
    const btn = firstVisible(document, SEL.followButton);
    if (!btn) {
      return { outcome: 'failed', stateBefore: null, stateAfter: null, failureReason: '未找到关注按钮' };
    }
    if (isActive(btn) || /已关注/.test(btn.textContent ?? '')) {
      return { outcome: 'already', stateBefore: 'active', stateAfter: 'active' };
    }
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    const confirmed = await waitForState(btn, 5000) || /已关注/.test(btn.textContent ?? '');
    if (confirmed) return { outcome: 'confirmed', stateBefore: 'inactive', stateAfter: 'active' };
    return { outcome: 'unknown', stateBefore: 'inactive', stateAfter: 'unchanged', failureReason: '关注状态未确认' };
  }

  // 详情关注按钮与点赞同屏：按按钮自身 class 精确查找，不要求严格可见性（弹窗动画/透明层会误判）。
  const detailFollow = document.querySelector<HTMLButtonElement>('button.reds-button-new.follow-button')
    ?? document.querySelector<HTMLButtonElement>('button.follow-button');
  if (detailFollow) {
    const followed = () => /已关注/.test(detailFollow.textContent ?? '')
      || detailFollow.classList.contains('followed')
      || detailFollow.classList.contains('is-following')
      || /已关注/.test(detailFollow.querySelector('.reds-button-new-text')?.textContent ?? '');
    if (followed()) {
      return { outcome: 'already', stateBefore: 'active', stateAfter: 'active', diag: `详情页已关注 · ${detailFollow.className}` };
    }
    detailFollow.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    const confirmed = await waitForState(detailFollow, 5000) || followed();
    if (confirmed) return { outcome: 'confirmed', stateBefore: 'inactive', stateAfter: 'active', diag: `详情页直接关注成功 · ${detailFollow.className}` };
    return { outcome: 'unknown', stateBefore: 'inactive', stateAfter: 'unchanged', failureReason: '详情页关注状态未确认' };
  }

  return { outcome: 'failed', stateBefore: null, stateAfter: null, failureReason: '未找到关注按钮' };
}

/** 收藏弹窗中选择预设收藏夹 */
export function selectFavoriteFolder(folderName: string): boolean {
  const dialog = firstVisible(document, SEL.favoriteDialog);
  if (!dialog) return false;
  // 先找文本完全匹配的收藏夹项，避免“默认收藏夹”误命中包含该文字的标题容器
  let fallback: Element | null = null;
  for (const selector of SEL.favoriteFolderItem) {
    const items = Array.from(dialog.querySelectorAll(selector));
    const exact = items.find((item) => textOf(item) === folderName);
    if (exact) {
      (exact as HTMLElement).click();
      return true;
    }
    fallback ??= items.find((item) => textOf(item).includes(folderName)) ?? null;
  }
  if (fallback) {
    (fallback as HTMLElement).click();
    return true;
  }
  return false;
}

/**
 * 自动发布评论（需显式开启）。
 * 通过语义选择器定位评论输入框与发布按钮；找不到则失败暂停，不猜测点击。
 */
export async function publishComment(draft: string): Promise<{ ok: boolean; reason?: string }> {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  /** 随机间隔：避免机械式的固定节奏（默认 1s 左右） */
  const jitter = (min = 700, max = 1300) => sleep(min + Math.random() * (max - min));
  const realClick = (el: Element): void => {
    // 先派发 mouse 事件序列，再由原生 click() 触发唯一的 click 事件
    // （不能同时 dispatch click + click()，否则监听器会执行两次）
    const opts = { bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new MouseEvent('mouseover', opts));
    el.dispatchEvent(new MouseEvent('mousedown', opts));
    el.dispatchEvent(new MouseEvent('mouseup', opts));
    (el as HTMLElement).click();
  };

  // 1) 先点击评论入口：「说点什么...」，找不到时退回同功能的「评论」按钮
  const findTrigger = (): Element | null =>
    firstVisible(document, ['[data-xhs-comment-trigger]'])
    ?? Array.from(document.querySelectorAll('span, div')).find(
      (el) => el.children.length === 0 && /^(说点什么|点击评论)/.test((el.textContent ?? '').trim()) && isVisible(el),
    )
    ?? Array.from(document.querySelectorAll('span, div')).find(
      (el) => el.children.length === 0 && /^评论$/.test((el.textContent ?? '').trim()) && isVisible(el),
    )
    ?? null;
  const trigger = findTrigger();
  if (!trigger) return { ok: false, reason: '未找到「说点什么...」/「评论」评论入口' };
  realClick(trigger);

  // 2) 等待编辑器渲染（随机 1s 左右）
  await jitter();

  // 3) 点击可编辑输入区 <p id="content-textarea">
  let inputEl: HTMLElement | null = firstVisible<HTMLElement>(document, [
    '#content-textarea',
    '.content-input[contenteditable="true"]',
    '.input-box [contenteditable="true"]',
  ]);
  if (!inputEl) return { ok: false, reason: '未找到评论输入框（页面结构可能变化）' };
  realClick(inputEl);
  await jitter(200, 500);

  const isEditable = (el: Element): boolean =>
    !el.hasAttribute('readonly') && !el.hasAttribute('disabled') &&
    ((el as HTMLElement).isContentEditable === true || el.tagName === 'TEXTAREA' || el.tagName === 'INPUT');
  if (!isEditable(inputEl)) return { ok: false, reason: '评论输入框不可编辑' };
  (inputEl as HTMLElement).focus();

  // 4) 输入评论文字（contenteditable / textarea 分别处理，用原生事件触发 Vue 响应式更新）
  if (inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement) {
    const proto = inputEl instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    setter?.call(inputEl, draft);
  } else {
    inputEl.textContent = draft;
    // 将光标放到末尾
    const range = document.createRange();
    range.selectNodeContents(inputEl);
    range.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }
  inputEl.dispatchEvent(new Event('input', { bubbles: true }));
  inputEl.dispatchEvent(new Event('change', { bubbles: true }));
  inputEl.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: draft }));
  // Blob 形式：部分编辑器通过 beforeinput 接受输入
  try {
    inputEl.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, inputType: 'insertText', data: draft }));
  } catch { /* 旧环境不支持 InputEvent 构造 */ }
  await sleep(300);

  // 5) 点击「发送」：输入前是 disabled + gray，需等待其被 Vue 激活
  let sendBtn: HTMLButtonElement | null = null;
  const findSend = (): HTMLButtonElement | null =>
    (firstVisible<HTMLButtonElement>(document, [
      '[data-xhs-comment-send]',
      '.right-btn-area button.btn.submit',
      'button.btn.submit',
    ]) ?? Array.from(document.querySelectorAll('button')).find(
      (b) => /^(发送|发布)$/.test((b.textContent ?? '').trim()) && isVisible(b),
    ) ?? null);
  for (let i = 0; i < 20; i++) {
    sendBtn = findSend();
    if (sendBtn && !sendBtn.hasAttribute('disabled') && !sendBtn.classList.contains('gray')) break;
    await sleep(100);
  }
  if (!sendBtn) return { ok: false, reason: '未找到评论发布按钮' };
  if (sendBtn.hasAttribute('disabled') || sendBtn.classList.contains('gray')) {
    return { ok: false, reason: '发布按钮处于禁用状态（评论可能未正确输入）' };
  }

  realClick(sendBtn);

  // 确认：输入框被清空 或 出现新评论文本
  const start = Date.now();
  while (Date.now() - start < 5000) {
    const text = inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement
      ? inputEl.value : inputEl.textContent ?? '';
    if (text.trim() === '' || document.body.textContent?.includes(draft.slice(0, 12))) {
      return { ok: true };
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  return { ok: false, reason: '发布后未观察到确认（评论可能已发出，请人工检查）' };
}

/**
 * 一次打开详情内连续执行该帖子的全部动作（顺序：like → favorite → follow → comment）。
 * 评论失败不会阻断前面的互动；任一动作都返回独立结果，由后台写入日志/审计。
 */
export async function executeBatch(
  actions: Array<{ action: 'like' | 'favorite' | 'follow' | 'comment'; text?: string }>,
  ctx: { title: string; authorName: string; enableComment?: boolean } = { title: '', authorName: '' },
): Promise<Array<{ action: string; result: ActionResponse | { ok: boolean; reason?: string } }>> {
  const results: Array<{ action: string; result: ActionResponse | { ok: boolean; reason?: string } }> = [];
  const order = ['like', 'favorite', 'follow', 'comment'] as const;
  const sorted = [...actions].sort((a, b) => order.indexOf(a.action) - order.indexOf(b.action));
  /** 动作之间的随机间隔（2–4s）：避免机械式连续点击 */
  const jitter = () => new Promise((r) => setTimeout(r, 2000 + Math.random() * 2000));
  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i]!;
    if (i > 0) await jitter();
    let result: ActionResponse | { ok: boolean; reason?: string };
    if (item.action === 'comment') {
      const text = item.text?.trim();
      if (!ctx.enableComment || !text) {
        result = { ok: false, reason: '评论未开启或草稿为空' };
      } else {
        result = await publishComment(text);
      }
    } else if (item.action === 'follow') {
      result = await executeFollow(ctx.authorName);
    } else {
      result = await executeAction(item.action, ctx.title, ctx.authorName);
    }
    results.push({ action: item.action, result });
  }
  return results;
}

/** content script 消息入口：一次详情会话内执行所有已批准动作 */
export async function handleExecuteBatch(msg: {
  actions?: Array<{ action: string; text?: string }>;
  title?: string; authorName?: string; comment?: boolean;
}): Promise<{ results: Array<{ action: string; result: ActionResponse | { ok: boolean; reason?: string } }> }> {
  const allowed = new Set(['like', 'favorite', 'follow', 'comment']);
  const actions = (msg.actions ?? [])
    .map((a) => ({ action: String(a?.action ?? '') as 'like' | 'favorite' | 'follow' | 'comment', text: typeof a?.text === 'string' ? a.text : undefined }))
    .filter((a) => allowed.has(a.action));
  return { results: await executeBatch(actions, { title: msg.title ?? '', authorName: msg.authorName ?? '', enableComment: !!msg.comment }) };
}

/** 从详情/卡片打开作者主页 */
export function navigateToAuthor(authorHref: string | null): boolean {
  if (!authorHref) return false;
  const url = new URL(authorHref, location.href);
  location.href = url.href;
  return true;
}

export function navigateBack(): void {
  history.back();
}
