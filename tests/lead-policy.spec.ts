import { test, expect } from '@playwright/test';
import { prefilterProfile, scoreLead, underageEvidence, type LeadPolicyConfig } from '../src/lead/policy';
import type { LeadAIDecision } from '../src/lead/types';

const config: LeadPolicyConfig = { targetScore: 70, maybeScore: 40, minAge: 20, excludeKeywords: ['IB', '返佣', '招商'] };

function decision(partial: Partial<LeadAIDecision> = {}): LeadAIDecision {
  return {
    customer_type: 'retail_trader',
    is_ib_or_broker: false,
    ib_evidence: [],
    age_band: '30-39',
    age_confidence: 0.8,
    gender_band: 'male',
    trader_signals: ['晒单'],
    lifestyle_signals: [],
    qualification_score: 70,
    decision: 'target',
    reasons: ['晒单交易'],
    ...partial,
  };
}

test.describe('线索本地策略', () => {
  test('IB/经纪一票否决', () => {
    const result = scoreLead(decision({ is_ib_or_broker: true, ib_evidence: ['招商开户'] }), config);
    expect(result.decision).toBe('reject');
    expect(result.hardReject).toBe(true);
    expect(result.reasons.join('')).toContain('招商开户');
  });

  test('ib_agent 类型即使 is_ib=false 也淘汰', () => {
    const result = scoreLead(decision({ customer_type: 'ib_agent' }), config);
    expect(result.decision).toBe('reject');
  });

  test('男性 +5、机构 +10 后进入目标档', () => {
    const result = scoreLead(decision({ qualification_score: 60 }), config);
    expect(result.score).toBe(65); // 60 + 5(男)，retail_trader 无机构加分
    expect(result.decision).toBe('maybe');

    const provider = scoreLead(decision({ qualification_score: 60, customer_type: 'tech_provider', gender_band: 'female' }), config);
    expect(provider.score).toBe(70); // 60 + 10(机构)
    expect(provider.decision).toBe('target');
  });

  test('营销号扣 20 分', () => {
    const result = scoreLead(decision({ customer_type: 'marketing', qualification_score: 50, gender_band: 'unknown' }), config);
    expect(result.score).toBe(30);
    expect(result.decision).toBe('reject');
  });

  test('观察档只入库', () => {
    const result = scoreLead(decision({ qualification_score: 40, gender_band: 'unknown' }), config);
    expect(result.score).toBe(40);
    expect(result.decision).toBe('maybe');
  });

  test('明确的未成年证据才淘汰；unknown 不淘汰', () => {
    expect(underageEvidence({ age_band: '<20', age_confidence: 0.9 }, 20)).not.toBeNull();
    expect(underageEvidence({ age_band: '<20', age_confidence: 0.2 }, 20)).toBeNull();
    expect(underageEvidence({ age_band: 'unknown', age_confidence: 0.9 }, 20)).toBeNull();
    const result = scoreLead(decision({ age_band: '<20', age_confidence: 0.9 }), config);
    expect(result.decision).toBe('reject');
    expect(result.hardReject).toBe(true);
  });

  test('分数钳制在 0-100', () => {
    expect(scoreLead(decision({ qualification_score: 99 }), config).score).toBe(100);
    expect(scoreLead(decision({ qualification_score: 0, gender_band: 'unknown' }), config).score).toBe(0);
  });

  test('简介/帖子命中排除词直接淘汰', () => {
    const hit = prefilterProfile({ nickname: '小王', bio: '外汇IB 返佣开户', posts: [] }, config.excludeKeywords);
    expect(hit.reject).toBe(true);
    expect(hit.reason).toContain('命中排除词');

    const clean = prefilterProfile({ nickname: '小王', bio: '喜欢交易', posts: [{ noteHref: null, title: 'EA 复盘', excerpt: '', hashtags: [] }] }, config.excludeKeywords);
    expect(clean.reject).toBe(false);
  });
});
