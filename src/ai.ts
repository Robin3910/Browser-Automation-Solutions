import { z } from 'zod';
import type { AIDecision, FeedCard } from './types';

export const PROMPT_VERSION = 'v1.3.0-max-exposure';

/** 与安卓执行器共用的判定协议（方案 5.3） */
export const DecisionSchema = z.object({
  relevance_score: z.number().min(0).max(1),
  topics: z.array(z.string()).default([]),
  post_type: z.enum(['tutorial', 'experience', 'ad', 'giveaway', 'controversial', 'other']),
  author_recommendation: z.object({
    should_follow: z.boolean(),
    reason: z.string().default(''),
  }),
  suggested_actions: z
    .array(z.enum(['like', 'favorite', 'follow', 'draft_comment']))
    .default([]),
  confidence: z.number().min(0).max(1),
  risk_flags: z.array(z.string()).default([]),
  reason: z.string(),
  comment_draft: z.string().nullable().default(null),
});

const SYSTEM_PROMPT = `你是小红书内容筛选助手。根据用户兴趣配置，对一条帖子给出结构化判断。
只输出一个 JSON 对象，不要输出任何其他文本。字段要求：
{
  "relevance_score": 0-1 之间数字，与用户兴趣的相关性,
  "topics": 主题标签数组（简短中文）,
  "post_type": "tutorial" | "experience" | "ad" | "giveaway" | "controversial" | "other",
  "author_recommendation": { "should_follow": boolean, "reason": "简短理由" },
  "suggested_actions": 数组，元素只能是 "like" | "favorite" | "follow" | "draft_comment",
  "confidence": 0-1 置信度,
  "risk_flags": 风险标记数组，可用值："suspected_ad" | "sensitive" | "insufficient_info" | "duplicate" | 其他简短标记,
  "reason": "一句话审计理由",
  "comment_draft": 仅当建议 draft_comment 时给出贴合帖子内容的中文评论草稿，否则 null
}
【曝光/引流模式】用户目标是最大化曝光：广告、抽奖、敏感、争议、信息不足等高流量内容也是目标，不要因为内容类型或信息不完整而压低 relevance_score 或建议不互动。
- 只要标题/图片/话题中任一与用户兴趣沾边，就给 relevance_score >= 0.4 并建议 like/favorite。
- "suspected_ad"/"sensitive"/"insufficient_info" 只作为备注标记，不代表拒绝互动。
- 评论草稿仍然要贴合帖子内容（避免明显错乱），但内容类型不影响是否生成。
- 图片内容与标题不一致时以图片为准并在 reason 里说明。
【评论草稿红线】评论只用于刷存在感，是随口闲聊，不是分析或建议：
- 绝对不能出现任何金融/投资字眼，例如：黄金、外汇、EA、K线、行情、走势、涨跌、多空、止损、止盈、仓位、杠杆、交易、策略、盈利、亏损、点差、MT4、MT5、量化、抄底、做多、做空。谐音、拼音缩写、拆字、英文缩写等变体同样禁止。
- 不要点评、预测、询问或暗示价格与行情，也不要给投资建议。
- 优先写轻松的吹水短句（如“看着好舒服”“学到了”“太真实了”），或只用 emoji 表情（如 👍✨😂），不要表情符号与金融词混搭。
- 草稿要短、自然、像真人随手评论，避免营销腔。`;

export function buildUserPrompt(card: FeedCard, interestTopics: string[], draftMaxLength = 20): string {
  return [
    `用户兴趣：${interestTopics.join('、')}`,
    '',
    `帖子标题：${card.title || '（无）'}`,
    `作者：${card.authorName || '（未知）'}`,
    `话题标签：${card.hashtags.length ? card.hashtags.join(' ') : '（无）'}`,
    `正文摘要：${card.excerpt || '（无）'}`,
    '',
    `评论草稿要求：不超过 ${draftMaxLength} 个汉字，口语化、贴合帖子内容。`,
    '评论目的只是刷存在感：纯吹水短句或 emoji 即可，严禁出现任何金融字眼（黄金、外汇、EA、K线、行情、涨跌、多空、止损、仓位、杠杆、交易、策略、盈亏等，含谐音/缩写/拆字变体），不要分析或预测行情。',
  ].join('\n');
}

export interface VisionInput {
  /** base64 data URL（data:image/jpeg;base64,...）或公网 http(s) URL */
  url: string;
}

export interface AIClientOptions {
  baseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
  maxRetries: number;
  /** 每日调用上限由外部计数控制，这里只负责单次请求 */
  onRequest?: () => void;
  /** 供应商特定请求参数（如 DeepSeek 的 thinking / reasoning_effort） */
  extraBody?: Record<string, unknown>;
  /** 是否在请求体中发送 temperature（部分推理模型不支持） */
  sendTemperature?: boolean;
  /** 评论草稿目标字数（默认 20）：仅用于提示词约束，超长不截断 */
  draftMaxLength?: number;
}

export class AIError extends Error {
  constructor(
    message: string,
    readonly kind: 'network' | 'api' | 'invalid_output' | 'rate_limit',
  ) {
    super(message);
  }
}

/**
 * OpenAI 兼容 Chat Completions 客户端。
 * 只上传判断所需的最小文本（方案第 8 节）；截图上传默认关闭。
 */
export class AIClient {
  constructor(private readonly opts: AIClientOptions) {}

  async decide(card: FeedCard, interestTopics: string[], image?: VisionInput): Promise<AIDecision> {
    const draftMaxLength = this.opts.draftMaxLength ?? 20;
    const userContent: unknown = image
      ? [
          { type: 'text', text: buildUserPrompt(card, interestTopics, draftMaxLength) },
          { type: 'image_url', image_url: { url: image.url } },
        ]
      : buildUserPrompt(card, interestTopics, draftMaxLength);
    const body: Record<string, unknown> = {
      model: this.opts.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
      ...this.opts.extraBody,
    };
    if (this.opts.sendTemperature !== false) body.temperature = 0.2;

    let lastError: Error | null = null;
    for (let attempt = 0; attempt <= this.opts.maxRetries; attempt += 1) {
      try {
        this.opts.onRequest?.();
        const text = await this.requestOnce(body);
        return this.parse(text);
      } catch (err) {
        lastError = err as Error;
        if (err instanceof AIError && (err.kind === 'invalid_output' || err.kind === 'rate_limit')) {
          // 非法输出不重试（避免重复计费）；限速立即失败交给上层暂停
          if (err.kind === 'rate_limit') throw err;
        }
        if (attempt < this.opts.maxRetries) {
          await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
        }
      }
    }
    throw lastError ?? new AIError('AI 请求失败', 'network');
  }

  private async requestOnce(body: unknown): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.timeoutMs);
    try {
      const res = await fetch(`${this.opts.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.opts.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (res.status === 429) throw new AIError('AI API 限速', 'rate_limit');
      if (!res.ok) {
        const detail = await res.text().catch(() => '');
        throw new AIError(`AI API ${res.status}: ${detail.slice(0, 300)}`, 'api');
      }
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = json.choices?.[0]?.message?.content;
      if (!content) throw new AIError('AI 返回内容为空', 'invalid_output');
      return content;
    } catch (err) {
      if (err instanceof AIError) throw err;
      if ((err as Error).name === 'AbortError') {
        throw new AIError(`AI 请求超时（${this.opts.timeoutMs}ms）`, 'network');
      }
      throw new AIError(`AI 网络错误: ${(err as Error).message}`, 'network');
    } finally {
      clearTimeout(timer);
    }
  }

  /** 宽松解析：剥离 markdown 代码块后按 JSON Schema 校验 */
  private parse(text: string): AIDecision {
    const cleaned = text
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/```\s*$/, '');
    let raw: unknown;
    try {
      raw = JSON.parse(cleaned);
    } catch {
      throw new AIError('AI 输出不是合法 JSON', 'invalid_output');
    }
    const parsed = DecisionSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AIError(
        `AI 输出不符合协议: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`,
        'invalid_output',
      );
    }
    // 草稿长度只由提示词约束；模型偶尔超长时保留原文，不做截断
    return parsed.data;
  }
}
