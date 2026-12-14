import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { collectCards, scrollOneScreen, parseCard } from '../src/browser/feed';
import { detectPageState } from '../src/browser/state';
import { ActionExecutor } from '../src/browser/actions';
import { ConfigSchema } from '../src/config';
import { SEL } from '../src/browser/selectors';

const stub = (name: string) => pathToFileURL(path.join(__dirname, 'stubs', name)).href;
const config = ConfigSchema.parse({ task: { interestTopics: ['AI'] } });

test.describe('信息流采集与页面状态', () => {
  test('解析信息流卡片：标题、作者、摘要、话题、链接', async ({ page }) => {
    await page.goto(stub('feed.html'));
    const { cards, failedParses } = await collectCards(page);
    expect(failedParses).toBe(0);
    expect(cards).toHaveLength(3);
    expect(cards[0]?.title).toContain('AI 效率工具');
    expect(cards[0]?.authorName).toBe('效率博主');
    expect(cards[0]?.hashtags).toContain('AI工具');
    expect(cards[0]?.noteHref).toContain('/explore/aaa111');
  });

  test('滚动懒加载后采集到新卡片', async ({ page }) => {
    await page.goto(stub('feed.html'));
    const before = await collectCards(page);
    expect(before.cards).toHaveLength(3);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(500);
    const after = await collectCards(page);
    expect(after.cards.length).toBeGreaterThan(3);
    expect(after.cards.some((c) => c.title.includes('懒加载'))).toBe(true);
  });

  test('卡片缺少标题与摘要时解析返回 null', async ({ page }) => {
    await page.setContent('<section class="note-item"><div class="footer"></div></section>');
    const card = page.locator(SEL.card.join(', ')).first();
    expect(await parseCard(card, 0)).toBeNull();
  });

  test('页面状态：信息流 / 验证页 / 登录页', async ({ page }) => {
    await page.goto(stub('feed.html'));
    expect(await detectPageState(page)).toBe('feed');

    await page.goto(stub('captcha.html'));
    expect(await detectPageState(page)).toBe('captcha');

    await page.goto(stub('login.html'));
    expect(await detectPageState(page)).toBe('login');
  });
});

test.describe('动作执行与状态确认', () => {
  test('点赞：点击后状态确认成功', async ({ page }) => {
    await page.goto(stub('feed.html'));
    const card = page.locator(SEL.card.join(', ')).first();
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.like(card);
    expect(result.outcome).toBe('confirmed');
    expect(result.stateBefore).toBe('inactive');
    expect(result.stateAfter).toBe('active');
  });

  test('已点赞的卡片返回 already，不重复点击', async ({ page }) => {
    await page.goto(stub('feed.html'));
    const like = page.locator(SEL.likeButton.join(', ')).first();
    await like.evaluate((el) => el.setAttribute('aria-pressed', 'true'));
    const card = page.locator(SEL.card.join(', ')).first();
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.like(card);
    expect(result.outcome).toBe('already');
  });

  test('点击后无状态变化时返回 unknown，不自动重试', async ({ page }) => {
    await page.setContent(`
      <section class="note-item">
        <span class="like-wrapper" role="button">赞</span>
      </section>`);
    await page.evaluate(() => {
      const el = document.querySelector('.like-wrapper') as HTMLElement;
      (window as unknown as { clicks: { n: number } }).clicks = { n: 0 };
      el.addEventListener('click', () => {
        (window as unknown as { clicks: { n: number } }).clicks.n += 1;
      });
    });
    const card = page.locator(SEL.card.join(', ')).first();
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.like(card);
    expect(result.outcome).toBe('unknown');
    // 未自动重试：只点击一次
    const clicks = await page.evaluate(() => (window as unknown as { clicks: { n: number } }).clicks.n);
    expect(clicks).toBe(1);
  });

  test('控件缺失时返回 failed', async ({ page }) => {
    await page.setContent('<section class="note-item"><span>无互动按钮</span></section>');
    const card = page.locator(SEL.card.join(', ')).first();
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.like(card);
    expect(result.outcome).toBe('failed');
  });

  test('收藏：确认成功并在弹窗中选择预设收藏夹', async ({ page }) => {
    await page.goto(stub('feed.html'));
    const card = page.locator(SEL.card.join(', ')).first();
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.favorite(card);
    expect(result.outcome).toBe('confirmed');
    const selected = await executor.selectFavoriteFolder();
    expect(selected).toBe(true);
    const folder = await page.locator('#favorite-dialog').getAttribute('data-selected');
    expect(folder).toBe('默认收藏夹');
  });

  test('关注：昵称校验一致后确认成功', async ({ page }) => {
    await page.goto(stub('author.html'));
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.followOnAuthorPage('效率博主');
    expect(result.outcome).toBe('confirmed');
  });

  test('关注：主页昵称不一致时拒绝执行', async ({ page }) => {
    await page.goto(stub('author.html'));
    const executor = new ActionExecutor(page, config, () => undefined);
    const result = await executor.followOnAuthorPage('完全不同的作者');
    expect(result.outcome).toBe('failed');
    expect(result.failureReason).toContain('不一致');
  });
});
