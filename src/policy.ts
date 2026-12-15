import type { AppConfig } from './config';
import type { AuditStore } from './db';
import type { AIDecision, ActionType, FeedCard, PolicyVerdict } from './types';

/**
 * 本地策略引擎：模型只提供建议，最终裁决在执行器本地（方案 5.3 / 第 7 节）。
 * 裁决顺序：排除词 → 帖子类型黑名单 → 置信度 → 相关性阈值 → 风险标记 → 动作开关 → 日配额
 */
export class PolicyEngine {
  constructor(
    private readonly config: AppConfig,
    private readonly store: AuditStore,
    private readonly now: () => number = Date.now,
  ) {}

  /** 本地关键词预筛（不调用 AI 即可拦截） */
  prefilter(card: FeedCard): { blocked: boolean; reason?: string } {
    if (!this.config.task.enableExcludeFilter) return { blocked: false };
    const text = `${card.title} ${card.excerpt} ${card.hashtags.join(' ')}`.toLowerCase();
    for (const kw of this.config.task.excludeKeywords) {
      if (kw && text.includes(kw.toLowerCase())) {
        return { blocked: true, reason: `命中排除词「${kw}」` };
      }
    }
    return { blocked: false };
  }

  /**
   * 根据 AI 判定给出允许执行的动作列表。
   * stage 控制动作范围：1=不执行任何动作；2=仅草稿；3=全部动作。
   */
  evaluate(decision: AIDecision): PolicyVerdict {
    const rejected: PolicyVerdict['rejected'] = [];
    const approved: ActionType[] = [];
    const stage = this.config.task.stage;

    const rejectAll = (reason: string): PolicyVerdict => ({
      approved: [],
      rejected: (['like', 'favorite', 'follow'] as ActionType[]).map((a) => ({ action: a, reason })),
      blocked: true,
      blockReason: reason,
    });

    if (decision.confidence < this.config.minConfidence) {
      return rejectAll(`置信度 ${decision.confidence.toFixed(2)} 低于阈值 ${this.config.minConfidence}`);
    }
    if (this.config.task.blockedPostTypes.includes(decision.post_type)) {
      return rejectAll(`帖子类型「${decision.post_type}」被排除`);
    }
    for (const flag of decision.risk_flags) {
      if (this.config.task.blockingRiskFlags.includes(flag)) {
        return rejectAll(`命中风险标记「${flag}」`);
      }
    }

    if (stage < 3) {
      return {
        approved: [],
        rejected: (['like', 'favorite', 'follow'] as ActionType[]).map((a) => ({
          action: a,
          reason: `阶段 ${stage} 不执行自动互动`,
        })),
        blocked: false,
      };
    }

    for (const action of ['like', 'favorite', 'follow'] as ActionType[]) {
      // follow 不要求 AI 显式建议：用户开启关注开关后按本地阈值/配额独立裁决
      if (action !== 'follow' && !decision.suggested_actions.includes(action)) {
        rejected.push({ action, reason: 'AI 未建议该动作' });
        continue;
      }
      if (!this.config.actions[action].enabled) {
        rejected.push({ action, reason: '动作开关未启用' });
        continue;
      }
      if (decision.relevance_score < this.config.thresholds[action]) {
        rejected.push({
          action,
          reason: `相关性 ${decision.relevance_score.toFixed(2)} 低于 ${action} 阈值 ${this.config.thresholds[action]}`,
        });
        continue;
      }
      // 关注不再依赖 author_recommendation.should_follow（开关/阈值/配额仍生效）
      if (!this.quotaAvailable(action)) {
        rejected.push({ action, reason: '已达日配额' });
        continue;
      }
      approved.push(action);
    }

    return { approved, rejected, blocked: false };
  }

  /** AI 建议草稿评论且达到阈值时允许生成草稿（阶段 2 起），并受评论日上限约束 */
  canDraftComment(decision: AIDecision): boolean {
    return (
      this.config.task.stage >= 2 &&
      decision.suggested_actions.includes('draft_comment') &&
      decision.confidence >= this.config.minConfidence &&
      decision.relevance_score >= this.config.thresholds.draftComment &&
      this.store.countCommentsToday() < this.config.actions.comment.dailyLimit &&
      typeof decision.comment_draft === 'string' &&
      decision.comment_draft.trim().length > 0
    );
  }

  quotaAvailable(action: ActionType): boolean {
    const used = this.store.countActionsToday(action);
    return used < this.config.actions[action].dailyLimit;
  }

  /** 冷却剩余毫秒，0 表示可以执行 */
  cooldownRemaining(action: ActionType): number {
    const last = this.store.lastActionAt(action);
    if (last === null) return 0;
    const remaining = last + this.config.actions[action].cooldownMs - this.now();
    return Math.max(0, remaining);
  }
}
