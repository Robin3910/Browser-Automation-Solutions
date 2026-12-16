import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ConfigSchema, type AppConfig } from '../src/config';
import { AuditStore } from '../src/db';
import { PolicyEngine } from '../src/policy';
import type { AIDecision } from '../src/types';

function makeConfig(overrides?: (c: AppConfig) => void): AppConfig {
  const config = ConfigSchema.parse({
    task: { interestTopics: ['AI 工具'], stage: 3, excludeKeywords: ['抽奖'] },
  });
  overrides?.(config);
  return config;
}

function makeStore(): AuditStore {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xhs-policy-'));
  return new AuditStore(dir);
}

function decision(partial: Partial<AIDecision> = {}): AIDecision {
  return {
    relevance_score: 0.9,
    topics: ['AI'],
    post_type: 'tutorial',
    author_recommendation: { should_follow: true, reason: '干货多' },
    suggested_actions: ['like', 'favorite', 'follow', 'draft_comment'],
    confidence: 0.9,
    risk_flags: [],
    reason: '工具教程，相关性强',
    comment_draft: '整理得很清楚，收藏了！',
    ...partial,
  };
}

test.describe('策略引擎', () => {
  test('高相关度时按动作开关放行，未启用的关注被拒绝', () => {
    const store = makeStore();
    const engine = new PolicyEngine(makeConfig((c) => { c.actions.follow.enabled = false; }), store);
    const verdict = engine.evaluate(decision());
    expect(verdict.blocked).toBe(false);
    expect(verdict.approved).toEqual(['like', 'favorite']); // follow 被显式关闭
    expect(verdict.rejected.find((r) => r.action === 'follow')?.reason).toContain('未启用');
    store.close();
  });

  test('关注开关开启时，不受 AI 未建议/不建议关注拦截', () => {
    const store = makeStore();
    const config = makeConfig((c) => { c.actions.follow.enabled = true; });
    const engine = new PolicyEngine(config, store);
    const verdict = engine.evaluate(decision({
      suggested_actions: ['like', 'favorite', 'draft_comment'],
      author_recommendation: { should_follow: false, reason: '未特别推荐' },
    }));
    expect(verdict.approved).toContain('follow');
    expect(verdict.rejected.some((r) => r.action === 'follow')).toBe(false);
    store.close();
  });

  test('低置信度时全部拒绝', () => {
    const store = makeStore();
    const engine = new PolicyEngine(makeConfig(), store);
    const verdict = engine.evaluate(decision({ confidence: 0.1 }));
    expect(verdict.blocked).toBe(true);
    expect(verdict.approved).toHaveLength(0);
    store.close();
  });

  test('最大化曝光：广告/风险标记/帖子类型均不拦截', () => {
    const store = makeStore();
    const engine = new PolicyEngine(makeConfig(), store);
    expect(engine.evaluate(decision({ post_type: 'ad' })).blocked).toBe(false);
    expect(engine.evaluate(decision({ risk_flags: ['suspected_ad'] })).blocked).toBe(false);
    expect(engine.evaluate(decision({ risk_flags: ['insufficient_info'] })).blocked).toBe(false);
    expect(engine.evaluate(decision({ risk_flags: ['sensitive'] })).blocked).toBe(false);
    store.close();
  });

  test('相关性未达动作阈值时逐项拒绝', () => {
    const store = makeStore();
    const engine = new PolicyEngine(makeConfig((c) => { c.actions.follow.enabled = false; }), store);
    const verdict = engine.evaluate(decision({ relevance_score: 0.55 }));
    expect(verdict.approved).toEqual(['like']); // like 阈值 0.5，follow 被关闭，favorite 阈值 0.7 未达
    expect(verdict.rejected.find((r) => r.action === 'favorite')?.reason).toContain('阈值');
    store.close();
  });

  test('阶段 1/2 不批准任何自动互动', () => {
    const store = makeStore();
    const stage1 = new PolicyEngine(makeConfig((c) => (c.task.stage = 1)), store);
    expect(stage1.evaluate(decision()).approved).toHaveLength(0);
    const stage2 = new PolicyEngine(makeConfig((c) => (c.task.stage = 2)), store);
    expect(stage2.evaluate(decision()).approved).toHaveLength(0);
    expect(stage2.canDraftComment(decision())).toBe(true);
    store.close();
  });

  test('日配额用尽后拒绝动作', () => {
    const store = makeStore();
    const config = makeConfig((c) => (c.actions.like.dailyLimit = 1));
    const engine = new PolicyEngine(config, store);
    store.saveAction('run-test', 'hash1', 'like', 'confirmed', 'inactive', 'active');
    const verdict = engine.evaluate(decision());
    expect(verdict.approved).not.toContain('like');
    expect(verdict.rejected.find((r) => r.action === 'like')?.reason).toContain('配额');
    store.close();
  });

  test('评论日上限用尽后不再生成草稿', () => {
    const store = makeStore();
    const config = makeConfig((c) => (c.actions.comment.dailyLimit = 1));
    const engine = new PolicyEngine(config, store);
    expect(engine.canDraftComment(decision())).toBe(true);
    store.saveComment('run-test', 'hash1', 'confirmed');
    expect(engine.canDraftComment(decision())).toBe(false);
    store.close();
  });

  test('历史累计按动作汇总成功次数', () => {
    const store = makeStore();
    store.saveAction('run-test', 'hash1', 'like', 'confirmed', null, null);
    store.saveAction('run-test', 'hash2', 'like', 'already', null, null);
    store.saveAction('run-test', 'hash3', 'like', 'failed', null, null);
    store.saveAction('run-test', 'hash4', 'favorite', 'confirmed', null, null);
    store.saveComment('run-test', 'hash5', 'confirmed');
    const totals = store.totalsByAction();
    expect(totals.like).toBe(2);
    expect(totals.favorite).toBe(1);
    expect(totals.follow).toBe(0);
    expect(totals.comment).toBe(1);
    store.close();
  });

  test('冷却时间计算', () => {
    const store = makeStore();
    const now = Date.now();
    const engine = new PolicyEngine(makeConfig(), store, () => now);
    store.saveAction('run-test', 'hash1', 'favorite', 'confirmed', 'inactive', 'active');
    expect(engine.cooldownRemaining('favorite')).toBeGreaterThan(0);
    expect(engine.cooldownRemaining('like')).toBe(0);
    store.close();
  });

  test('排除词过滤默认关闭；显式开启后生效', () => {
    const store = makeStore();
    const defaultEngine = new PolicyEngine(makeConfig(), store);
    const card = {
      index: 0,
      title: '【抽奖】关注送好礼',
      excerpt: '',
      authorName: '营销号',
      authorHref: null,
      noteHref: null,
      hashtags: [],
    };
    expect(defaultEngine.prefilter(card).blocked).toBe(false);
    const enabled = new PolicyEngine(makeConfig((c) => {
      c.task.enableExcludeFilter = true;
      c.task.excludeKeywords = ['抽奖'];
    }), store);
    expect(enabled.prefilter(card).blocked).toBe(true);
    store.close();
  });

  test('评论草稿要求达到阈值且带草稿文本', () => {
    const store = makeStore();
    const config = makeConfig((c) => (c.task.stage = 2));
    const engine = new PolicyEngine(config, store);
    expect(engine.canDraftComment(decision({ relevance_score: 0.45 }))).toBe(false);
    expect(engine.canDraftComment(decision({ comment_draft: null }))).toBe(false);
    expect(engine.canDraftComment(decision())).toBe(true);
    store.close();
  });

  test('帖子去重：同一文本哈希只登记一次', () => {
    const store = makeStore();
    const card = {
      index: 0,
      title: '同一帖子',
      excerpt: '相同摘要',
      authorName: '作者',
      authorHref: null,
      noteHref: null,
      hashtags: [],
    };
    expect(store.registerPost(card, 'hash-x')).toBe(true);
    expect(store.registerPost(card, 'hash-x')).toBe(false);
    store.close();
  });
});
