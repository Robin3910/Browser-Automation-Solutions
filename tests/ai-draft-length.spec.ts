import { test, expect } from '@playwright/test';
import { AIClient, buildUserPrompt } from '../src/ai';
import type { FeedCard } from '../src/types';

const card: FeedCard = {
  index: 0,
  noteHref: 'https://www.xiaohongshu.com/explore/abc',
  title: '三个 AI 效率工具实测',
  excerpt: '对比表很清晰',
  authorName: '效率博主',
  authorHref: null,
  hashtags: ['#AI'],
};

function decisionJson(commentDraft: string | null): string {
  return JSON.stringify({
    relevance_score: 0.9,
    topics: ['AI'],
    post_type: 'tutorial',
    author_recommendation: { should_follow: false, reason: '' },
    suggested_actions: commentDraft ? ['like', 'draft_comment'] : ['like'],
    confidence: 0.9,
    risk_flags: [],
    reason: '相关',
    comment_draft: commentDraft,
  });
}

/** 用本地 fetch 桩替代网络，验证解析与截断逻辑 */
function stubFetch(content: string): () => void {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({
    choices: [{ message: { content } }],
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch;
  return () => { globalThis.fetch = original; };
}

test.describe('评论草稿长度约束', () => {
  test('提示词包含可配置的字数要求', () => {
    expect(buildUserPrompt(card, ['AI'], 20)).toContain('不超过 20 个汉字');
    expect(buildUserPrompt(card, ['AI'], 35)).toContain('不超过 35 个汉字');
  });

  test('提示词禁止评论出现金融字眼', () => {
    const prompt = buildUserPrompt(card, ['AI'], 20);
    expect(prompt).toContain('严禁出现任何金融字眼');
    expect(prompt).toContain('黄金');
    expect(prompt).toContain('外汇');
    expect(prompt).toContain('K线');
  });

  test('模型偶尔超长时保留原文，不截断', async () => {
    const longDraft = '这份对比表真的非常详细，我认真看完了，已经收藏起来了！';
    const restore = stubFetch(decisionJson(longDraft));
    try {
      const client = new AIClient({ baseUrl: 'http://stub', model: 'stub', apiKey: 'x', timeoutMs: 1000, maxRetries: 0, draftMaxLength: 20 });
      const decision = await client.decide(card, ['AI']);
      expect(decision.comment_draft).toBe(longDraft);
    } finally {
      restore();
    }
  });

  test('未超长的草稿保持原样', async () => {
    const restore = stubFetch(decisionJson('整理得很清楚，收藏了！'));
    try {
      const client = new AIClient({ baseUrl: 'http://stub', model: 'stub', apiKey: 'x', timeoutMs: 1000, maxRetries: 0 });
      const decision = await client.decide(card, ['AI']);
      expect(decision.comment_draft).toBe('整理得很清楚，收藏了！');
    } finally {
      restore();
    }
  });
});
