/**
 * 线索判定 AI 客户端：OpenAI 兼容 Chat Completions + JSON 输出校验。
 * 只发送判定所需的最小文本（昵称/简介/IP属地/近期帖子标题摘要话题/那条评论），不发图片。
 */
import { z } from 'zod';
import type { Commenter, LeadAIDecision, ProfileSnapshot } from './types';

export const LEAD_PROMPT_VERSION = 'lead-v1.0.0';

export const LeadDecisionSchema = z.object({
  customer_type: z.enum(['retail_trader', 'tech_provider', 'ib_agent', 'broker_staff', 'marketing', 'unknown']),
  is_ib_or_broker: z.boolean(),
  ib_evidence: z.array(z.string()).default([]),
  age_band: z.enum(['<20', '20-29', '30-39', '40+', 'unknown']),
  age_confidence: z.number().min(0).max(1).default(0),
  gender_band: z.enum(['male', 'female', 'unknown']),
  trader_signals: z.array(z.string()).default([]),
  lifestyle_signals: z.array(z.string()).default([]),
  qualification_score: z.number().min(0).max(100),
  decision: z.enum(['target', 'maybe', 'reject']),
  reasons: z.array(z.string()).default([]),
});

const SYSTEM_PROMPT = `你是小红书用户画像筛选助手，帮助识别「交易类目标客户」。
背景：客户是做黄金/外汇交易的散户，以及提供 EA、策略、技术服务的机构服务商；
他们自己通常也做交易。外汇 IB、经纪、代理、返佣、招商开户的人是竞争对手或渠道，不是客户。

只输出一个 JSON 对象，不要输出任何其他文本。字段：
{
  "customer_type": "retail_trader" | "tech_provider" | "ib_agent" | "broker_staff" | "marketing" | "unknown",
  "is_ib_or_broker": boolean（是否为外汇 IB/经纪/代理/返佣/招商开户）,
  "ib_evidence": 字符串数组（判定为 IB 的证据原文片段）,
  "age_band": "<20" | "20-29" | "30-39" | "40+" | "unknown",
  "age_confidence": 0-1（对年龄判断的置信度）,
  "gender_band": "male" | "female" | "unknown",
  "trader_signals": 字符串数组（晒单、EA、MT4/MT5、行情复盘、指标、策略、交易相关证据）,
  "lifestyle_signals": 字符串数组（生活日常、健身、咖啡、旅行等真实个人痕迹）,
  "qualification_score": 0-100（综合客户资格分）,
  "decision": "target" | "maybe" | "reject",
  "reasons": 字符串数组（简短中文理由）
}
评分参考：
- 内容与 EA/交易/行情/理财相关：高
- 晒订单、交易截图、MT4/MT5、EA、指标、复盘：高
- 有生活日常、像真实个人用户：加分
- 机构服务商（做 EA/策略/托管）：加分
- IB/经纪/返佣/招商：is_ib_or_broker=true，低分
- 营销号/广告/纯搬运：低分
- 年龄只能从明确证据推断（自我介绍、帖子内容），信息不足时必须给 "unknown" 且 age_confidence 低；
  不要因为年轻化的表达就猜 <20。
性别同样只从明确证据推断，否则 "unknown"。`;

export function buildLeadPrompt(profile: ProfileSnapshot, comment: Commenter, postsToAnalyze: number): string {
  const posts = profile.posts.slice(0, postsToAnalyze).map((p, i) => {
    const tags = p.hashtags.length ? ` 话题：${p.hashtags.join(' ')}` : '';
    return `${i + 1}. 标题：${p.title || '（无）'}${tags}\n   摘要：${p.excerpt || '（无）'}`;
  });
  return [
    `目标用户兴趣：交易、外汇、黄金、EA、策略、行情`,
    '',
    `昵称：${profile.nickname || '（未知）'}`,
    `简介：${profile.bio || '（无）'}`,
    `IP属地：${profile.ipLocation || '（未知）'}`,
    `粉丝：${profile.followers ?? '未知'} 关注：${profile.following ?? '未知'} 获赞与收藏：${profile.likesAndCollects ?? '未知'}`,
    '',
    `近期帖子（最多 ${postsToAnalyze} 篇）：`,
    posts.length ? posts.join('\n') : '（无）',
    '',
    `TA 在该帖子下的评论：${comment.commentSnippet || '（无）'}`,
  ].join('\n');
}

export class LeadAIError extends Error {
  constructor(message: string, readonly kind: 'network' | 'api' | 'invalid_output' | 'rate_limit') {
    super(message);
  }
}

export interface LeadAIOptions {
  baseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
  maxRetries: number;
  extraBody?: Record<string, unknown>;
  sendTemperature?: boolean;
}

export class LeadAIClient {
  constructor(private readonly opts: LeadAIOptions) {}

  async judge(profile: ProfileSnapshot, comment: Commenter, postsToAnalyze: number): Promise<LeadAIDecision> {
    const body: Record<string, unknown> = {
      model: this.opts.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildLeadPrompt(profile, comment, postsToAnalyze) },
      ],
      ...this.opts.extraBody,
    };
    if (this.opts.sendTemperature !== false) body.temperature = 0.2;

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= this.opts.maxRetries; attempt += 1) {
      try {
        const text = await this.requestOnce(body);
        return this.parse(text);
      } catch (err) {
        lastError = err as Error;
        if (err instanceof LeadAIError && err.kind === 'rate_limit') throw err;
        if (attempt < this.opts.maxRetries) {
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        }
      }
    }
    throw lastError ?? new LeadAIError('AI 请求失败', 'network');
  }

  private async requestOnce(body: unknown): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
    try {
      const res = await fetch(`${this.opts.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.opts.apiKey}` },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (res.status === 429) throw new LeadAIError('AI API 限速', 'rate_limit');
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new LeadAIError(`AI API ${res.status}: ${detail.slice(0, 300)}`, 'api');
      }
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const content = json.choices?.[0]?.message?.content;
      if (!content) throw new LeadAIError('AI 返回内容为空', 'invalid_output');
      return content;
    } catch (err) {
      if (err instanceof LeadAIError) throw err;
      if ((err as Error).name === 'AbortError') {
        throw new LeadAIError(`AI 请求超时（${this.opts.timeoutMs}ms）`, 'network');
      }
      throw new LeadAIError(`AI 网络错误: ${(err as Error).message}`, 'network');
    } finally {
      clearTimeout(timer);
    }
  }

  private parse(text: string): LeadAIDecision {
    const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    let raw: unknown;
    try {
      raw = JSON.parse(cleaned);
    } catch {
      throw new LeadAIError('AI 输出不是合法 JSON', 'invalid_output');
    }
    const parsed = LeadDecisionSchema.safeParse(raw);
    if (!parsed.success) {
      throw new LeadAIError(
        `AI 输出不符合协议: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`,
        'invalid_output',
      );
    }
    return parsed.data;
  }
}
