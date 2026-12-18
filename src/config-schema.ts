/**
 * 配置 schema（纯逻辑，无 Node 依赖）。
 * 由 Playwright 版（src/config.ts）与浏览器扩展版共同复用，
 * 保证两版配置结构、判定协议与默认值一致。
 */
import { z } from 'zod';

const PostTypeEnum = z.enum([
  'tutorial',
  'experience',
  'ad',
  'giveaway',
  'controversial',
  'other',
]);

const ActionSwitchSchema = z.object({
  enabled: z.boolean(),
  dailyLimit: z.number().int().min(0),
  cooldownMs: z.number().int().min(0),
});

/**
 * 线索挖掘（独立任务线）：从帖子评论区进入评论者主页，判定是否为目标客户。
 * 与信息流互动任务分开配置、分开统计。
 */
const LeadMiningSchema = z
  .object({
    enabled: z.boolean().default(true),
    /** 命中多少个目标客户后结束（与评论扫描上限任一达到即结束） */
    maxTargetsPerRun: z.number().int().min(1).max(500).default(10),
    /** 最多扫描多少条评论 */
    maxCommentsScan: z.number().int().min(1).max(5000).default(200),
    /** 最多打开多少个主页（保护上限） */
    maxProfilesPerRun: z.number().int().min(1).max(2000).default(100),
    /** 每个主页分析几篇帖子 */
    profilePostsToAnalyze: z.number().int().min(1).max(30).default(6),
    /** 目标客户分数线（0-100） */
    targetScore: z.number().int().min(0).max(100).default(70),
    /** 观察档下限（低于此分淘汰） */
    maybeScore: z.number().int().min(0).max(100).default(40),
    /** 最低年龄：只有明确低于该年龄的证据才淘汰 */
    minAge: z.number().int().min(0).max(100).default(20),
    /** 是否保存淘汰线索（默认只存目标/观察） */
    saveRejected: z.boolean().default(false),
    /** 命中即淘汰的关键词（IB/经纪/返佣等） */
    excludeKeywords: z
      .array(z.string())
      .default(['IB', '返佣', '招商', '开户', '入金', '代理', '经纪人', '平台商']),
    /** 每个目标点赞几篇帖子 */
    likePostsPerTarget: z.number().int().min(0).max(10).default(2),
    /** 判定为目标后是否自动关注 */
    followTargets: z.boolean().default(true),
    /** 判定为目标后是否自动点赞其帖子 */
    likeTargets: z.boolean().default(true),
    /** 滚动评论区时的停顿 */
    commentScrollPauseMs: z.number().int().min(300).default(1500),
  })
  .default({});

export const ConfigSchema = z.object({
  browser: z
    .object({
      userDataDir: z.string().default('.profile'),
      headless: z.boolean().default(false),
    })
    .default({}),
  task: z
    .object({
      /** 1=只读探测 2=AI 建议 3=受控自动互动 */
      stage: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(3),
      interestTopics: z.array(z.string().min(1)).min(1),
      excludeKeywords: z.array(z.string()).default([]),
      /** 整个任务的目标扫描数：累计达到后结束；未达到则持续滚动 */
      maxCardsPerSession: z.number().int().min(1).max(10000).default(30),
      scrollPauseMs: z.number().int().min(500).default(2500),
      /** 卡片之间/每个步骤之间的间隔（毫秒），可在侧边栏配置 */
      actionPauseMs: z.number().int().min(500).default(3000),
      maxConsecutiveFailures: z.number().int().min(1).default(3),
      /** 出错时跳过当前帖子继续（默认关闭：出问题暂停等待人工处理） */
      skipOnFailure: z.boolean().default(false),
      /** 排除词过滤：曝光模式下默认关闭，任何帖子都进入判断 */
      enableExcludeFilter: z.boolean().default(false),
      blockedPostTypes: z.array(PostTypeEnum).default([]),
      // 曝光/引流取向：不做任何内容风险拦截，广告/敏感/信息不足都放行
      blockingRiskFlags: z.array(z.string()).default([]),
      /** Web 端收藏弹窗默认选择的收藏夹名称 */
      favoriteFolder: z.string().default('默认收藏夹'),
      /** 无新增卡片多少次滚动后结束 */
      maxEmptyScrolls: z.number().int().min(1).default(4),
    })
    .default({ interestTopics: ['AI 工具'] }),
  ai: z
    .object({
      baseUrl: z.string().default('https://api.openai.com/v1'),
      model: z.string().default('gpt-4o-mini'),
      /** 优先从环境变量读取密钥；不建议明文写入配置文件 */
      apiKeyEnv: z.string().default('OPENAI_API_KEY'),
      apiKey: z.string().optional(),
      timeoutMs: z.number().int().min(1000).default(30000),
      maxRetries: z.number().int().min(0).max(5).default(2),
      dailyCallLimit: z.number().int().min(1).default(300),
      /** 多模态封面分析默认关闭（方案 8：上传前提示隐私影响） */
      enableScreenshot: z.boolean().default(false),
      /** 供应商特定参数（如 DeepSeek: {"thinking":{"type":"disabled"}}），优先级高于内置默认值 */
      extraBody: z.record(z.unknown()).default({}),
      /** 不发送 temperature（部分推理模型要求） */
      sendTemperature: z.boolean().default(true),
      /** 自动发布评论（需用户显式开启，默认关闭；合规风险自负） */
      autoComment: z.boolean().default(false),
      /** 评论草稿目标字数：仅用于提示词约束，超长不截断 */
      draftMaxLength: z.number().int().min(5).max(200).default(20),
      /** 多模态识别：把封面图一起发给模型（默认开启，失败自动降级为纯文本） */
      enableVision: z.boolean().default(true),
    })
    .default({}),
  thresholds: z
    .object({
      like: z.number().min(0).max(1).default(0.5),
      favorite: z.number().min(0).max(1).default(0.7),
      follow: z.number().min(0).max(1).default(0.5),
      draftComment: z.number().min(0).max(1).default(0.5),
    })
    .default({}),
  minConfidence: z.number().min(0).max(1).default(0.2),
  actions: z
    .object({
      like: ActionSwitchSchema.default({
        enabled: true,
        dailyLimit: 9999,
        cooldownMs: 60_000,
      }),
      favorite: ActionSwitchSchema.default({
        enabled: true,
        dailyLimit: 9999,
        cooldownMs: 120_000,
      }),
      follow: ActionSwitchSchema.default({
        enabled: true,
        dailyLimit: 9999,
        cooldownMs: 300_000,
      }),
      /** 自动评论的每日上限（与 like/favorite/follow 分开统计；0 = 不限制之外的意图由 UI 说明） */
      comment: z
        .object({ dailyLimit: z.number().int().min(0).default(9999) })
        .default({}),
    })
    .default({}),
  server: z
    .object({
      port: z.number().int().min(1).max(65535).default(3123),
    })
    .default({}),
  dirs: z
    .object({
      dataDir: z.string().default('data'),
      artifactsDir: z.string().default('artifacts'),
      /** 保留最近 N 次任务的 trace/截图（方案 6） */
      keepRuns: z.number().int().min(1).default(3),
    })
    .default({}),
  leadMining: LeadMiningSchema,
  /**
   * 跨任务帖子去重：互动完成后记录帖子唯一 ID 并同步到管理后台，
   * 后续任务遇到已互动过的帖子整帖跳过（服务器不可达时继续跑，只靠本地记录）。
   */
  dedup: z
    .object({
      enabled: z.boolean().default(true),
      /** 互动记录接口地址；留空则复用 reporting.endpoint */
      endpoint: z.string().default(''),
    })
    .default({}),
  reporting: z
    .object({
      /** 管理后台地址；留空则不上报（扩展端会在 storage 里填入写死的默认值） */
      endpoint: z.string().default(''),
      /** 上报 token（建议用环境变量传入） */
      token: z.string().default(''),
      tokenEnv: z.string().default('ADMIN_REPORT_TOKEN'),
      accountId: z.string().default('acc-01'),
      accountLabel: z.string().default(''),
      deviceName: z.string().default(''),
      timeoutMs: z.number().int().min(500).default(10_000),
      /** outbox 文件（相对 dataDir） */
      outboxFile: z.string().default('report-outbox.json'),
    })
    .default({}),
  /** 企业微信机器人推送：任务完成 / 卡住暂停时通知 */
  notify: z
    .object({
      enabled: z.boolean().default(true),
      /** 企业微信机器人 webhook 地址；留空则不推送 */
      webhookUrl: z.string().default(''),
      /** 任务正常结束时推送 */
      onFinished: z.boolean().default(true),
      /** 任务暂停/异常卡住时推送 */
      onPaused: z.boolean().default(true),
    })
    .default({}),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export const DEFAULT_CONFIG: AppConfig = ConfigSchema.parse({
  task: { interestTopics: ['AI 工具', '效率工具', '读书笔记'] },
});

/** 生成示例配置（init 命令用），所有字段显式写出便于用户修改 */
export function configTemplate(): string {
  return JSON.stringify(
    {
      browser: { userDataDir: '.profile', headless: false },
      task: {
        stage: 3,
        interestTopics: ['AI 工具', '效率工具', '读书笔记'],
        excludeKeywords: ['抽奖', '刷单', '代运营'],
        maxCardsPerSession: 30,
        scrollPauseMs: 2500,
        actionPauseMs: 3000,
        maxConsecutiveFailures: 3,
        skipOnFailure: false,
        enableExcludeFilter: false,
        blockedPostTypes: [],
        blockingRiskFlags: [],
        favoriteFolder: '默认收藏夹',
        maxEmptyScrolls: 4,
      },
      ai: {
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
        apiKeyEnv: 'OPENAI_API_KEY',
        timeoutMs: 30000,
        maxRetries: 2,
        dailyCallLimit: 300,
        enableScreenshot: false,
        extraBody: {},
        sendTemperature: true,
        autoComment: false,
        draftMaxLength: 20,
        enableVision: true,
      },
      thresholds: { like: 0.5, favorite: 0.7, follow: 0.5, draftComment: 0.5 },
      minConfidence: 0.2,
      actions: {
        like: { enabled: true, dailyLimit: 9999, cooldownMs: 60000 },
        favorite: { enabled: true, dailyLimit: 9999, cooldownMs: 120000 },
        follow: { enabled: true, dailyLimit: 9999, cooldownMs: 300000 },
        comment: { dailyLimit: 9999 },
      },
      server: { port: 3123 },
      dirs: { dataDir: 'data', artifactsDir: 'artifacts', keepRuns: 3 },
      leadMining: {
        enabled: true,
        maxTargetsPerRun: 10,
        maxCommentsScan: 200,
        maxProfilesPerRun: 100,
        profilePostsToAnalyze: 6,
        targetScore: 70,
        maybeScore: 40,
        minAge: 20,
        saveRejected: false,
        excludeKeywords: ['IB', '返佣', '招商', '开户', '入金', '代理', '经纪人', '平台商'],
        likePostsPerTarget: 2,
        followTargets: true,
        likeTargets: true,
        commentScrollPauseMs: 1500,
      },
      reporting: {
        endpoint: '',
        token: '',
        tokenEnv: 'ADMIN_REPORT_TOKEN',
        accountId: 'acc-01',
        accountLabel: '',
        deviceName: '',
        timeoutMs: 10000,
        outboxFile: 'report-outbox.json',
      },
      dedup: { enabled: true, endpoint: '' },
      notify: {
        enabled: true,
        webhookUrl: '',
        onFinished: true,
        onPaused: true,
      },
    },
    null,
    2,
  );
}
