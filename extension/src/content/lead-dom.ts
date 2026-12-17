/**
 * 线索挖掘的页面 DOM 操作（content script 内运行，不依赖 CDP/Playwright）：
 * - 评论区：采集评论者（头像/昵称链接 → 主页链接、用户 id）
 * - 个人主页：采集昵称/简介/IP/粉丝/近期帖子
 * - 动作：关注、点赞主页帖子
 * - 导航：评论区 → 主页 → 返回
 *
 * 所有元素定位失败都返回明确原因，由后台暂停，不猜测点击。
 */
import type { Commenter, ProfileSnapshot } from '../../../src/lead/types';
import { truncate } from '../shared/utils-browser';

function isVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  const style = window.getComputedStyle(el);
  return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
}

function textOf(el: Element | null, max = 400): string {
  return el ? truncate((el.textContent ?? '').replace(/\s+/g, ' ').trim(), max) : '';
}

function realClick(el: Element): void {
  const opts = { bubbles: true, cancelable: true, view: window };
  el.dispatchEvent(new MouseEvent('mouseover', opts));
  el.dispatchEvent(new MouseEvent('mousedown', opts));
  el.dispatchEvent(new MouseEvent('mouseup', opts));
  (el as HTMLElement).click();
}

function userIdFromHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const m = href.match(/\/user\/profile\/([0-9a-zA-Z]+)/);
  return m?.[1] ?? null;
}

// ---------------- 评论区 ----------------

/**
 * 采集当前 DOM 中可见的评论者。
 * 依据真实结构：.comment-item .avatar a[href*="/user/profile/"]、.author .name。
 */
export function collectCommenters(): Commenter[] {
  const items = Array.from(document.querySelectorAll('.comment-item'));
  const out: Commenter[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const link = item.querySelector<HTMLAnchorElement>('a[href*="/user/profile/"]');
    const href = link?.getAttribute('href') ?? null;
    const userId = link?.getAttribute('data-user-id') ?? userIdFromHref(href);
    if (!userId || seen.has(userId)) continue;
    seen.add(userId);
    const nickname = textOf(item.querySelector('.author .name, .author-wrapper .name'), 60);
    const avatar = item.querySelector<HTMLImageElement>('.avatar img.avatar-item, .avatar img');
    const content = textOf(item.querySelector('.content'), 300);
    out.push({
      platformUserId: userId,
      nickname,
      profileHref: href ? new URL(href, location.href).href : `/user/profile/${userId}`,
      avatarUrl: avatar?.getAttribute('src') ?? null,
      commentSnippet: content,
    });
  }
  return out;
}

/** 在详情弹窗内滚动评论区（滚动时加载更多评论） */
export async function scrollComments(pauseMs: number): Promise<void> {
  const list = document.querySelector('.comments-container, .comment-inner-container, .list-container');
  if (list) {
    list.scrollBy({ top: Math.min(list.clientHeight * 0.8, 700), behavior: 'smooth' });
  } else {
    window.scrollBy({ top: Math.min(window.innerHeight * 0.8, 800), behavior: 'smooth' });
  }
  await new Promise((r) => setTimeout(r, Math.max(300, pauseMs)));
}

// ---------------- 个人主页 ----------------

function parseCount(text: string): number | null {
  const t = text.trim().replace(/,/g, '');
  if (!t) return null;
  if (t.endsWith('万')) return Math.round(parseFloat(t) * 10_000);
  if (t.endsWith('亿')) return Math.round(parseFloat(t) * 100_000_000);
  const n = Number(t.replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function countByLabel(label: string): number | null {
  const nodes = Array.from(document.querySelectorAll('.user-interactions .clickable, .data-info .clickable'));
  for (const node of nodes) {
    const shows = node.querySelector('.shows')?.textContent ?? '';
    const count = node.querySelector('.count')?.textContent ?? '';
    if (shows.includes(label)) return parseCount(count);
  }
  return null;
}

/** 采集个人主页画像（含近期帖子标题/摘要/话题） */
export function collectProfile(maxPosts: number): ProfileSnapshot | null {
  const nickname = textOf(document.querySelector('.user-name, .user-nickname .user-name'), 60);
  if (!nickname && !location.pathname.includes('/user/profile/')) return null;
  const avatar = document.querySelector<HTMLImageElement>('.avatar img.user-image, .avatar img');
  const bio = textOf(document.querySelector('.user-desc, .desc, .user-content .user-desc'), 300);
  const ipLocation = textOf(document.querySelector('.user-IP'), 60).replace(/^IP属地[:：]\s*/, '');
  const genderIcon = document.querySelector('.gender use')?.getAttribute('href') ?? '';
  const genderHint = genderIcon.includes('#female') ? 'female' : genderIcon.includes('#male') ? 'male' : 'unknown';

  const posts: ProfileSnapshot['posts'] = [];
  const notes = Array.from(document.querySelectorAll('section.note-item'));
  for (const note of notes.slice(0, maxPosts)) {
    const link = note.querySelector<HTMLAnchorElement>('a[href*="/explore/"], a.cover');
    const title = textOf(note.querySelector('.footer .title span, .footer .title'), 120);
    const excerpt = textOf(note.querySelector('.footer .desc'), 200);
    const hashtags: string[] = [];
    for (const tag of Array.from(note.querySelectorAll('.footer .bottom .tag, .tag'))) {
      const t = textOf(tag, 30).replace(/^#/, '');
      if (t) hashtags.push(t);
    }
    if (!title && !excerpt) continue;
    posts.push({ noteHref: link?.getAttribute('href') ?? null, title, excerpt, hashtags: hashtags.slice(0, 8) });
  }

  const userId = userIdFromHref(location.pathname) ?? '';
  return {
    platformUserId: userId,
    nickname,
    profileHref: location.href,
    avatarUrl: avatar?.getAttribute('src') ?? null,
    bio,
    ipLocation,
    followers: countByLabel('粉丝'),
    following: countByLabel('关注'),
    likesAndCollects: countByLabel('获赞'),
    genderHint,
    posts,
  };
}

/** 主页内关注（已有「已关注」文本则视为 already） */
export async function followOnProfile(expectedName: string): Promise<{
  outcome: 'confirmed' | 'already' | 'unknown' | 'failed';
  failureReason?: string;
}> {
  // 昵称校验：防止在错误页面误关注
  const name = textOf(document.querySelector('.user-name, .user-nickname .user-name'), 60);
  if (name && expectedName && !name.includes(expectedName.slice(0, 12)) && !expectedName.includes(name.slice(0, 12))) {
    return { outcome: 'failed', failureReason: `昵称不一致：页面=${name} 期望=${expectedName}` };
  }
  const btn = document.querySelector<HTMLButtonElement>('button.follow-button, .xhs-user-follow-area button');
  if (!btn) return { outcome: 'failed', failureReason: '未找到关注按钮' };
  const followed = () =>
    /已关注/.test(btn.textContent ?? '') || btn.classList.contains('followed');
  if (followed()) return { outcome: 'already' };
  realClick(btn);
  const start = Date.now();
  while (Date.now() - start < 5000) {
    if (followed()) return { outcome: 'confirmed' };
    await new Promise((r) => setTimeout(r, 200));
  }
  return { outcome: 'unknown', failureReason: '关注后未观察到「已关注」状态' };
}

/**
 * 点赞主页上的第 index 篇帖子（不打开帖子）。
 * 真实结构：span.like-wrapper > svg.like-icon use[href="#like_b"]，已点赞为 #liked。
 */
export async function likeProfilePost(index: number): Promise<{
  outcome: 'confirmed' | 'already' | 'unknown' | 'failed';
  failureReason?: string;
}> {
  const wrappers = Array.from(document.querySelectorAll('.note-item .like-wrapper, .feeds-container .like-wrapper'))
    .filter((el) => isVisible(el));
  const wrapper = wrappers[index];
  if (!wrapper) return { outcome: 'failed', failureReason: `主页上找不到第 ${index + 1} 个可点赞帖子` };

  const isLiked = (el: Element): boolean => {
    const use = el.querySelector('use');
    const ref = (use?.getAttribute('href') ?? use?.getAttribute('xlink:href') ?? '').toLowerCase();
    if (ref.includes('liked') || ref.includes('like_fill')) return true;
    if (ref.includes('like_b') || ref === '#like') return false;
    return el.classList.contains('like-active') && ref.includes('liked');
  };

  if (isLiked(wrapper)) return { outcome: 'already' };
  const before = wrapper.querySelector('.count')?.textContent ?? '';
  realClick(wrapper.querySelector('svg.like-icon') ?? wrapper);
  const start = Date.now();
  while (Date.now() - start < 4000) {
    const fresh = document.querySelectorAll('.note-item .like-wrapper')[index] ?? wrapper;
    if (isLiked(fresh)) return { outcome: 'confirmed' };
    await new Promise((r) => setTimeout(r, 200));
  }
  const after = wrapper.querySelector('.count')?.textContent ?? '';
  return { outcome: 'unknown', failureReason: `点赞后未观察到状态变化（计数 ${before} → ${after}）` };
}

/** 打开评论者主页（同一标签页内导航） */
export function openProfile(href: string): { ok: boolean; reason?: string } {
  if (!href) return { ok: false, reason: '主页链接为空' };
  location.href = new URL(href, location.href).href;
  return { ok: true };
}

/** 返回上一页（评论区/帖子） */
export function goBack(): void {
  history.back();
}
