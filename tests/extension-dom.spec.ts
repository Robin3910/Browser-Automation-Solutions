import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const stub = (name: string) => pathToFileURL(path.join(__dirname, 'stubs', name)).href;
const domBundle = path.resolve(__dirname, '..', 'dist-extension-test', 'dom.js');

/** 在桩页面注入扩展 DOM 逻辑（构建后的 bundle） */
async function loadDom(page: import('@playwright/test').Page): Promise<void> {
  await page.addScriptTag({ path: domBundle });
  // 测试 bundle 通过 globalName 暴露为 window.xhsExtTest.api
  await page.evaluate(() => {
    (window as unknown as { xhsExtTest: unknown }).xhsExtTest =
      (window as unknown as { xhsExtTest: { api: unknown } }).xhsExtTest.api;
  });
}

test.describe('扩展版 Content Script（DOM 逻辑）', () => {
  test('采集信息流卡片：标题/作者/摘要/话题/链接与状态识别', async ({ page }) => {
    await page.goto(stub('feed.html'));
    await loadDom(page);
    const result = await page.evaluate(() => window.xhsExtTest.collectCards());
    expect(result.pageState).toBe('feed');
    expect(result.cards).toHaveLength(3);
    expect(result.cards[0]?.title).toContain('AI 效率工具');
    expect(result.cards[0]?.authorName).toBe('效率博主');
    expect(result.cards[0]?.hashtags).toContain('AI工具');
    expect(result.cards[0]?.noteHref).toContain('/explore/aaa111');
  });

  test('滚动后追加懒加载卡片可被采集', async ({ page }) => {
    await page.goto(stub('feed.html'));
    await loadDom(page);
    const before = await page.evaluate(() => window.xhsExtTest.collectCards());
    expect(before.cards).toHaveLength(3);
    await page.evaluate(() => window.xhsExtTest.scrollOnce(100));
    // 桩页懒加载在滚动到底时追加卡片；确保真正滚到底并等待 MutationObserver
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(800);
    const after = await page.evaluate(() => window.xhsExtTest.collectCards());
    expect(after.cards.some((c) => c.title.includes('懒加载'))).toBe(true);
  });

  test('状态识别：信息流 / 验证页 / 登录页', async ({ page }) => {
    for (const [file, expected] of [
      ['feed.html', 'feed'],
      ['captcha.html', 'captcha'],
      ['login.html', 'login'],
    ] as const) {
      await page.goto(stub(file));
      await loadDom(page);
      const state = await page.evaluate(() => window.xhsExtTest.detectState());
      expect(state).toBe(expected);
    }
  });

  test('状态识别：作者主页路径', async ({ page }) => {
    await page.route('**/user/profile/**', (route) => route.fulfill({ path: path.join(__dirname, 'stubs', 'author.html'), contentType: 'text/html' }));
    await page.goto('https://www.xiaohongshu.com/user/profile/test123');
    await loadDom(page);
    expect(await page.evaluate(() => window.xhsExtTest.detectState())).toBe('author_page');
  });

  test('点赞：点击后状态确认；已点赞不重复点击', async ({ page }) => {
    await page.goto(stub('feed.html'));
    await loadDom(page);
    const result = await page.evaluate(async () => {
      const card = window.xhsExtTest.collectCards().cards[0]!;
      return window.xhsExtTest.executeAction('like', card.title, card.authorName);
    });
    expect(result.outcome).toBe('confirmed');
    expect(result.stateBefore).toBe('inactive');
    expect(result.stateAfter).toBe('active');

    const second = await page.evaluate(async () => {
      const card = window.xhsExtTest.collectCards().cards[0]!;
      return window.xhsExtTest.executeAction('like', card.title, card.authorName);
    });
    expect(second.outcome).toBe('already');
  });

  test('收藏：确认并选择预设收藏夹', async ({ page }) => {
    await page.goto(stub('feed.html'));
    await loadDom(page);
    const result = await page.evaluate(async () => {
      const card = window.xhsExtTest.collectCards().cards[0]!;
      return window.xhsExtTest.executeAction('favorite', card.title, card.authorName);
    });
    expect(result.outcome).toBe('confirmed');
    const selected = await page.evaluate(() => window.xhsExtTest.selectFavoriteFolder('默认收藏夹'));
    expect(selected).toBe(true);
    expect(await page.locator('#favorite-dialog').getAttribute('data-selected')).toBe('默认收藏夹');
  });

  test('控件缺失时返回 failed', async ({ page }) => {
    await page.setContent('<section class="note-item"><div class="footer"><div class="title"><span>标题</span></div></div></section>');
    await loadDom(page);
    const result = await page.evaluate(async () => window.xhsExtTest.executeAction('like', '标题', ''));
    expect(result.outcome).toBe('failed');
  });

  test('关注：昵称一致时确认，不一致时拒绝', async ({ page }) => {
    await page.goto(stub('author.html'));
    await loadDom(page);
    const ok = await page.evaluate(() => window.xhsExtTest.executeFollow('效率博主'));
    expect(ok.outcome).toBe('confirmed');

    await page.goto(stub('author.html'));
    await loadDom(page);
    const bad = await page.evaluate(() => window.xhsExtTest.executeFollow('完全不同的作者'));
    expect(bad.outcome).toBe('failed');
    expect(bad.failureReason).toContain('不一致');
  });

  test('卡片无标题与摘要时解析返回 null', async ({ page }) => {
    await page.setContent('<section class="note-item"><div class="footer"></div></section>');
    await loadDom(page);
    const result = await page.evaluate(() => {
      const el = document.querySelector('.note-item')!;
      return window.xhsExtTest.parseFeedCard(el, 0);
    });
    expect(result).toBeNull();
  });

  test('按真实详情结构：打开弹窗→点赞/收藏/关注/评论→关闭', async ({ page }) => {
    await page.goto(stub('detail.html'));
    await loadDom(page);

    // 初始为信息流
    expect(await page.evaluate(() => window.xhsExtTest.detectState())).toBe('feed');

    // 打开详情弹窗（点击 a.cover，SPA 弹窗）
    const opened = await page.evaluate(() => window.xhsExtTest.openNote('测试帖子标题', '/explore/abc123'));
    expect(opened.ok).toBe(true);
    expect(await page.evaluate(() => window.xhsExtTest.detectState())).toBe('detail');
    expect(await page.evaluate(() => (window as unknown as { __opens: number }).__opens)).toBe(1);

    // 详情页互动栏点赞/收藏（必须命中 .interact-container 内的按钮，而非信息流卡片）
    const like = await page.evaluate(() => window.xhsExtTest.executeAction('like', '测试帖子标题', ''));
    expect(like.outcome).toBe('confirmed');
    const fav = await page.evaluate(() => window.xhsExtTest.executeAction('favorite', '测试帖子标题', ''));
    expect(fav.outcome).toBe('confirmed');

    // 详情页直接关注（无需进作者主页）
    const follow = await page.evaluate(() => window.xhsExtTest.executeFollow('任何昵称'));
    expect(follow.outcome).toBe('confirmed');

    // 评论：点击"说点什么" → contenteditable 输入 → 点发送
    const comment = await page.evaluate(() => window.xhsExtTest.publishComment('测试评论内容'));
    expect(comment.ok).toBe(true);
    expect(await page.evaluate(() => (window as unknown as { __comment: string }).__comment)).toBe('测试评论内容');

    // 关闭弹窗返回信息流
    const closed = await page.evaluate(() => window.xhsExtTest.closeNote());
    expect(closed).toBe(true);
    expect(await page.evaluate(() => (window as unknown as { __closes: number }).__closes)).toBe(1);
    expect(await page.evaluate(() => window.xhsExtTest.detectState())).toBe('feed');
  });

  test('关闭详情绝不 history.back：点击关闭被拦截时确定性回到信息流，而不是退到消息页', async ({ page }) => {
    // 先访问「消息」页，把消息页压入浏览历史（模拟用户开始任务前停留在消息页）
    await page.route('**/notification', (route) => route.fulfill({ path: path.join(__dirname, 'stubs', 'notification.html'), contentType: 'text/html' }));
    await page.route('https://www.xiaohongshu.com/explore', (route) => route.fulfill({ path: path.join(__dirname, 'stubs', 'feed.html'), contentType: 'text/html' }));
    await page.goto('https://www.xiaohongshu.com/notification');
    await page.goto(stub('detail.html'));
    await loadDom(page);

    // 打开详情后，拦截关闭按钮的点击（模拟 XHS 关闭按钮未生效 / 结构变化）
    await page.evaluate(() => window.xhsExtTest.openNote('测试帖子标题', '/explore/abc123'));
    expect(await page.evaluate(() => window.xhsExtTest.detectState())).toBe('detail');
    await page.evaluate(() => {
      document.querySelector('.close')?.addEventListener('click', (e) => e.stopImmediatePropagation(), { capture: true });
    });

    // 关闭失败 → 兜底 location.replace 回到信息流；绝不应退到消息页
    await page.evaluate(() => window.xhsExtTest.closeNote());
    await page.waitForURL('**/explore', { timeout: 5000 });
    expect(new URL(page.url()).pathname).not.toContain('/notification');
  });

  test('新版详情结构：engage-bar 下点赞/收藏/关注/评论均可用', async ({ page }) => {
    await page.goto(stub('detail-new.html'));
    await loadDom(page);

    const opened = await page.evaluate(() => window.xhsExtTest.openNote('新版详情测试', '/explore/new123'));
    expect(opened.ok).toBe(true);

    const like = await page.evaluate(() => window.xhsExtTest.executeAction('like', '新版详情测试', ''));
    expect(like.outcome).toBe('confirmed');
    const fav = await page.evaluate(() => window.xhsExtTest.executeAction('favorite', '新版详情测试', ''));
    expect(fav.outcome).toBe('confirmed');
    const selected = await page.evaluate(() => window.xhsExtTest.selectFavoriteFolder('默认收藏夹'));
    expect(selected).toBe(true);
    const follow = await page.evaluate(() => window.xhsExtTest.executeFollow('任何昵称'));
    expect(follow.outcome).toBe('confirmed');

    const comment = await page.evaluate(() => window.xhsExtTest.publishComment('新版评论内容'));
    expect(comment.ok).toBe(true);
    expect(await page.evaluate(() => (window as unknown as { __comment: string }).__comment)).toBe('新版评论内容');
  });

  test('like-active 恒定存在时按 use href 判断：未点赞可点赞，已点赞跳过', async ({ page }) => {
    await page.goto(stub('detail-new.html'));
    await loadDom(page);
    await page.evaluate(() => window.xhsExtTest.openNote('新版详情测试', '/explore/new123'));

    // 初始 HTML 的 like-wrapper 带 like-active，但 use=#like_b，应判定为未点赞
    const first = await page.evaluate(() => window.xhsExtTest.executeAction('like', '新版详情测试', ''));
    expect(first.outcome).toBe('confirmed');
    expect(first.stateBefore).toBe('inactive');
    expect(first.stateAfter).toBe('active');

    const second = await page.evaluate(() => window.xhsExtTest.executeAction('like', '新版详情测试', ''));
    expect(second.outcome).toBe('already');
    expect(await page.locator('#detail-mount .like-wrapper use').getAttribute('href')).toBe('#liked');
  });

  test('executeBatch 在同一次打开内按 like→favorite→follow→comment 顺序全部执行', async ({ page }) => {
    await page.goto(stub('detail-new.html'));
    await loadDom(page);
    await page.evaluate(() => window.xhsExtTest.openNote('新版详情测试', '/explore/new123'));

    const results = await page.evaluate(() => window.xhsExtTest.executeBatch([
      { action: 'comment', text: '批量评论内容' },
      { action: 'follow' },
      { action: 'favorite' },
      { action: 'like' },
    ], { title: '新版详情测试', authorName: '任何昵称', enableComment: true }));

    expect(results.map((r: { action: string }) => r.action)).toEqual(['like', 'favorite', 'follow', 'comment']);
    expect(results.every((r: { result: { outcome?: string; ok?: boolean } }) => r.result?.outcome === 'confirmed' || r.result?.ok === true)).toBe(true);
    // 全程只打开一次详情
    expect(await page.evaluate(() => (window as unknown as { __opens: number }).__opens ?? 1)).toBe(1);
    expect(await page.evaluate(() => (window as unknown as { __comment: string }).__comment)).toBe('批量评论内容');
  });

  test('新版 reds-button-new follow-button 可在详情内直接关注', async ({ page }) => {
    await page.goto(stub('detail-follow-new.html'));
    await loadDom(page);
    const result = await page.evaluate(() => window.xhsExtTest.executeFollow('测试作者'));
    expect(result.outcome).toBe('confirmed');
    expect(await page.evaluate(() => (window as unknown as { __followed: boolean }).__followed)).toBe(true);
    expect(await page.locator('.follow-button').evaluate((el) => el.classList.contains('followed'))).toBe(true);
  });

  test('关注后 again 返回 already（followed class + 已关注文本）', async ({ page }) => {
    await page.goto(stub('detail-follow-new.html'));
    await loadDom(page);
    await page.evaluate(() => window.xhsExtTest.executeFollow('测试作者'));
    const again = await page.evaluate(() => window.xhsExtTest.executeFollow('测试作者'));
    expect(again.outcome).toBe('already');
  });

  test('关注按钮在页面顶层（不在详情容器内）也能直接关注', async ({ page }) => {
    await page.goto(stub('detail-follow-top.html'));
    await loadDom(page);
    const result = await page.evaluate(() => window.xhsExtTest.executeFollow('测试作者'));
    expect(result.outcome).toBe('confirmed');
    expect(await page.evaluate(() => (window as unknown as { __followed: boolean }).__followed)).toBe(true);
  });

  test('关注按钮在详情弹窗内（同页含作者信息）也能直接关注', async ({ page }) => {
    await page.goto(stub('detail-follow-in-modal.html'));
    await loadDom(page);
    const result = await page.evaluate(() => window.xhsExtTest.executeFollow('测试作者'));
    expect(result.outcome).toBe('confirmed');
    expect(await page.evaluate(() => (window as unknown as { __followed: boolean }).__followed)).toBe(true);
  });

  test('评论：先点击“说点什么...”再向 #content-textarea 输入', async ({ page }) => {
    await page.goto(stub('detail-new.html'));
    await loadDom(page);
    await page.evaluate(() => window.xhsExtTest.openNote('新版详情测试', '/explore/new123'));

    expect(await page.locator('#content-textarea').isVisible()).toBe(false);
    const result = await page.evaluate(() => window.xhsExtTest.publishComment('先点再说'));
    expect(result.ok).toBe(true);
    expect(await page.evaluate(() => (window as unknown as { __comment: string }).__comment)).toBe('先点再说');
    expect(await page.locator('#content-textarea').isVisible()).toBe(true);
  });
});
