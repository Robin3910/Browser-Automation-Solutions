import type { Locator, Page } from 'playwright';
import type { FeedCard } from '../types';
import { truncate } from '../utils';
import { SEL } from './selectors';

/**
 * 信息流卡片采集（方案 5.2 / 5.3）。
 * 每轮重新获取卡片句柄，不缓存跨滚动的旧句柄。
 */

async function textOf(locator: Locator | null): Promise<string> {
  if (!locator) return '';
  return (await locator.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
}

async function attrOf(locator: Locator | null, name: string): Promise<string | null> {
  if (!locator) return null;
  return locator.getAttribute(name).catch(() => null);
}

async function firstInside(parent: Locator, selectors: readonly string[]): Promise<Locator | null> {
  for (const selector of selectors) {
    const loc = parent.locator(selector).first();
    if ((await loc.count().catch(() => 0)) > 0) return loc;
  }
  return null;
}

/** 从单张卡片解析结构化内容；关键字段缺失返回 null */
export async function parseCard(card: Locator, index: number): Promise<FeedCard | null> {
  const title = await textOf(await firstInside(card, SEL.cardTitle));
  const authorName = await textOf(await firstInside(card, SEL.cardAuthor));
  const excerpt = await textOf(await firstInside(card, SEL.cardExcerpt));

  if (!title && !excerpt) return null;

  const linkLoc = await firstInside(card, SEL.cardLink);
  const noteHref = await attrOf(linkLoc, 'href');
  const noteId = (noteHref?.match(/\/(?:explore|discovery\/item)\/([0-9a-zA-Z]+)/)?.[1])
    ?? (await attrOf(card, 'data-note-id'))
    ?? null;

  const authorLinkLoc = await firstInside(card, SEL.cardAuthorLink);
  const authorHref = await attrOf(authorLinkLoc, 'href');
  const coverLoc = await firstInside(card, SEL.cardCover);
  const coverUrl = (await attrOf(coverLoc, 'src')) ?? (await attrOf(coverLoc, 'data-src'));

  const hashtags: string[] = [];
  for (const selector of SEL.cardTags) {
    const tagLoc = card.locator(selector);
    const count = Math.min(await tagLoc.count().catch(() => 0), 10);
    for (let i = 0; i < count; i += 1) {
      const text = await textOf(tagLoc.nth(i));
      if (text) hashtags.push(text.replace(/^#/, ''));
    }
    if (hashtags.length > 0) break;
  }

  return {
    index,
    noteHref,
    noteId,
    title: truncate(title, 120),
    excerpt: truncate(excerpt, 400),
    authorName: truncate(authorName, 40),
    authorHref,
    hashtags: hashtags.slice(0, 8),
    coverUrl,
  };
}

export interface CollectResult {
  cards: FeedCard[];
  failedParses: number;
  totalCards: number;
}

/** 采集当前 DOM 中全部卡片（每轮重新查询，句柄不跨轮复用） */
export async function collectCards(page: Page): Promise<CollectResult> {
  const container =
    page.locator(SEL.feedContainer.join(', ')).first();
  const scope = (await container.count().catch(() => 0)) > 0 ? container : page;
  const cardLocator = scope.locator(SEL.card.join(', '));
  const totalCards = await cardLocator.count().catch(() => 0);

  const cards: FeedCard[] = [];
  let failedParses = 0;
  for (let i = 0; i < totalCards; i += 1) {
    try {
      const parsed = await parseCard(cardLocator.nth(i), i);
      if (parsed) cards.push(parsed);
      else failedParses += 1;
    } catch {
      failedParses += 1;
    }
  }
  return { cards, failedParses, totalCards };
}

/** 正常浏览节奏的滚动：滚动一屏并等待渲染（不使用隐藏接口翻页） */
export async function scrollOneScreen(page: Page, pauseMs: number): Promise<void> {
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(pauseMs);
}

/** 点击卡片封面进入详情页（新标签页会被合并回当前页处理） */
export async function openCard(card: Locator, page: Page): Promise<Page> {
  const link = await firstInside(card, SEL.cardLink);
  const popupPromise = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null);

  if (link) {
    await link.click().catch(async () => {
      await card.click().catch(() => undefined);
    });
  } else {
    await card.click({ position: { x: 5, y: 5 } }).catch(() => undefined);
  }

  const popup = await popupPromise;
  if (popup) {
    await popup.waitForLoadState('domcontentloaded').catch(() => undefined);
    await popup.waitForTimeout(1200);
    return popup;
  }
  await page.waitForTimeout(1500);
  return page;
}

/** 返回信息流（详情页会原地渲染或新开标签，做兼容处理） */
export async function ensureFeed(page: Page): Promise<void> {
  if (/\/explore\/[0-9a-zA-Z]/.test(page.url())) {
    await page.goBack({ timeout: 10_000 }).catch(async () => {
      await page.keyboard.press('Escape').catch(() => undefined);
    });
    await page.waitForTimeout(1200);
  }
}
