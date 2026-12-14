import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT_DIR = 'artifacts/cdp-probe';
const LIMIT = 10;

async function getCdpUrl(): Promise<string> {
  if (process.env.CDP_URL) return process.env.CDP_URL;
  const api = process.env.BITBROWSER_API || 'http://127.0.0.1:54345';
  const profileId = process.env.BITBROWSER_PROFILE_ID;
  if (!profileId) throw new Error('Set CDP_URL or BITBROWSER_PROFILE_ID');
  const res = await fetch(`${api}/browser/ports`, { method: 'POST' });
  const json = await res.json() as { success?: boolean; data?: Record<string, string> };
  if (!json.success || !json.data?.[profileId]) throw new Error(`No CDP port for profile ${profileId}`);
  return `http://127.0.0.1:${json.data[profileId]}`;
}

function textOf(value) {
  return (value || '').replace(/\s+/g, ' ').trim();
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.connectOverCDP(await getCdpUrl(), { timeout: 15_000 });
  try {
    const contexts = browser.contexts();
    const context = contexts[0];
    if (!context) throw new Error('No browser context from CDP');
    const page = context.pages().find((p) => p.url().includes('xiaohongshu.com/explore'))
      ?? context.pages().find((p) => p.url().includes('xiaohongshu.com'));
    if (!page) throw new Error('No Xiaohongshu tab found; please open xiaohongshu.com/explore in BitBrowser');

    const loginModalVisible = await page.locator('.login-container, .login-modal, .login-box').first().isVisible().catch(() => false);
    const loginHint = (await page.locator('body').innerText()).includes('登录后推荐更懂你的笔记');
    const cardCount = await page.locator('section.note-item').count();
    const state = {
      url: page.url(),
      loginModalVisible,
      loginHint,
      cardCount,
      stage: 1,
      readonly: true,
    };
    console.log('页面状态:', JSON.stringify(state, null, 2));

    if (loginModalVisible || loginHint) {
      console.log('检测到登录弹窗/登录提示，只读探测仍可采集当前可见卡片；自动互动前需人工确认登录态。');
    }

    const cards = page.locator('section.note-item');
    const limit = Math.min(LIMIT, cardCount);
    const posts = [];
    for (let i = 0; i < limit; i += 1) {
      const card = cards.nth(i);
      const id = await card.getAttribute('data-note-id').catch(() => null);
      const title = textOf(await card.locator('.title, a.title').first().innerText().catch(() => ''));
      const author = textOf(await card.locator('.author, .name, a.author').first().innerText().catch(() => ''));
      const likes = textOf(await card.locator('.like, .like-count, .count').first().innerText().catch(() => ''));
      const href = await card.locator('a.cover').first().getAttribute('href').catch(() => null);
      posts.push({ index: i, id, title, author, likes, href });
    }
    console.log('\n只读采集结果（前 10 条）:');
    console.log(JSON.stringify(posts, null, 2));

    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const out = `${OUT_DIR}/posts-${ts}.json`;
    fs.writeFileSync(out, JSON.stringify({ state, posts }, null, 2), 'utf8');
    console.log(`\n已保存: ${out}`);
  } finally {
    // 只断开 CDP，不关闭比特浏览器窗口
    await browser.close();
  }
}

main().catch((err) => { console.error('ERROR', err.message); process.exitCode = 1; });
