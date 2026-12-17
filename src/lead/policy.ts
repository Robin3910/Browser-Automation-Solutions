/**
 * 线索挖掘本地策略：硬规则预筛 + 评分裁决。
 * AI 只给建议（画像判断），最终目标/观察/淘汰由这里决定，规则可读、可测试。
 */
import type { LeadAIDecision, LeadScore, ProfileSnapshot } from './types';

export interface LeadPolicyConfig {
  targetScore: number;
  maybeScore: number;
  minAge: number;
  excludeKeywords: string[];
}

export interface PrefilterResult {
  reject: boolean;
  reason?: string;
}

/** 命中 IB/经纪类关键词（不调用 AI 直接淘汰） */
export function prefilterProfile(
  profile: Pick<ProfileSnapshot, 'bio' | 'posts' | 'nickname'>,
  excludeKeywords: string[],
): PrefilterResult {
  const haystack = [
    profile.nickname,
    profile.bio,
    ...profile.posts.map((p) => `${p.title} ${p.excerpt} ${p.hashtags.join(' ')}`),
  ].join('\n').toLowerCase();
  for (const keyword of excludeKeywords) {
    const needle = keyword.trim().toLowerCase();
    if (needle && haystack.includes(needle)) {
      return { reject: true, reason: `简介或内容命中排除词「${keyword}」` };
    }
  }
  return { reject: false };
}

/** 明确的未成年信号：命中即淘汰；不确定（unknown）不淘汰 */
export function underageEvidence(
  decision: Pick<LeadAIDecision, 'age_band' | 'age_confidence'>,
  minAge: number,
): string | null {
  if (minAge <= 18) return null;
  if (decision.age_band !== '<20') return null;
  if (decision.age_confidence < 0.5) return null;
  return `年龄证据显示低于 ${minAge} 岁（置信 ${decision.age_confidence.toFixed(2)}）`;
}

/**
 * 本地评分：AI 的基础分 + 规则加减分，再按阈值裁决。
 * - IB/经纪：一票否决
 * - 男性加 5 分（男女都是目标，只是男性权重更高）
 * - 机构服务商加 10 分
 * - 营销号扣 20 分
 */
export function scoreLead(decision: LeadAIDecision, config: LeadPolicyConfig): LeadScore {
  const reasons: string[] = [...decision.reasons];
  const underage = underageEvidence(decision, config.minAge);

  if (decision.is_ib_or_broker || decision.customer_type === 'ib_agent') {
    return {
      score: 0,
      decision: 'reject',
      reasons: [...reasons, 'IB/经纪/代理身份', ...decision.ib_evidence],
      hardReject: true,
    };
  }
  if (underage) {
    return { score: 0, decision: 'reject', reasons: [...reasons, underage], hardReject: true };
  }

  let score = Math.max(0, Math.min(100, decision.qualification_score));
  if (decision.gender_band === 'male') {
    score += 5;
    reasons.push('男性权重 +5');
  }
  if (decision.customer_type === 'tech_provider') {
    score += 10;
    reasons.push('机构/技术服务商 +10');
  }
  if (decision.customer_type === 'marketing') {
    score -= 20;
    reasons.push('疑似营销号 -20');
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  const finalDecision = score >= config.targetScore ? 'target' : score >= config.maybeScore ? 'maybe' : 'reject';
  return { score, decision: finalDecision, reasons, hardReject: false };
}
