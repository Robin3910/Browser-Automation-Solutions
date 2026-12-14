import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser } from 'playwright';
import { ConfigSchema, type AppConfig } from '../src/config';
import { AuditStore } from '../src/db';
import { Orchestrator } from '../src/orchestrator';
import { RuntimeController } from '../src/runtime';
import { RunLogger } from '../src/utils';
import { AIClient, AIError } from '../src/ai';
import type { AIDecision, FeedCard } from '../src/types';

const stubs = (name: string) => pathToFileURL(path.join(__dirname, 'stubs', name)).href;

/** Stub AI：按标题返回预置判定，记录调用次数 */
class StubAI extends AIClient {
  calls: string[] = [];
  constructor(private readonly handler: (card: FeedCard) => AIDecision) {
    super({ baseUrl: 'http://stub', model: 'stub', apiKey: 'x', timeoutMs: 1000, maxRetries: 0 });
  }
  override async decide(card: FeedCard): Promise<AIDecision> {
    this.calls.push(card.title);
    return this.handler(card);
  }
}

function goodDecision(): AIDecision {
  return {
    relevance_score: 0.95,
    topics: ['AI'],
    post_type: 'tutorial',
    author_recommendation: { should_follow: false, reason: '' },
    suggested_actions: ['like', 'favorite'],
    confidence: 0.95,
    risk_flags: [],
    reason: '工具教程相关性强',
    comment_draft: null,
  };
}

async function runOrchestrator(opts: {
  stage: 1 | 2 | 3;
  ai?: AIClient | null;
  maxCards?: number;
  actionPauseMs?: number;
  feedUrl?: string;
  /** 暂停时自动处理的钩子（如 stop），避免测试挂起 */
  onPause?: (runtime: RuntimeController) => void;
}): Promise<{ summary: Awaited<ReturnType<Orchestrator['run']>>; store: AuditStore; browser: Browser }> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xhs-e2e-'));
  const config: AppConfig = ConfigSchema.parse({
    browser: { mode: 'launch', userDataDir: path.join(dir, 'profile'), headless: true },
    task: {
      stage: opts.stage,
      interestTopics: ['AI 工具'],
      excludeKeywords: ['抽奖'],
      enableExcludeFilter: true, // 测试需显式开启，产品默认关闭（最大化曝光）
      maxCardsPerSession: opts.maxCards ?? 6,
      maxEmptyScrolls: 2,
    },
    actions: {
      like: { enabled: true, dailyLimit: 10, cooldownMs: 0 },
      favorite: { enabled: true, dailyLimit: 10, cooldownMs: 0 },
      follow: { enabled: false, dailyLimit: 10, cooldownMs: 0 },
    },
    ai: { enableScreenshot: false, dailyCallLimit: 100, timeoutMs: 1000, maxRetries: 0 },
    dirs: {
      dataDir: path.join(dir, 'data'),
      artifactsDir: path.join(dir, 'artifacts'),
      keepRuns: 1,
    },
  });

  const store = new AuditStore(config.dirs.dataDir);
  const runtime = new RuntimeController();
  runtime.onEvent((event) => {
    if ('state' in event && event.state === 'paused' && opts.onPause) {
      // 延迟一拍，确保 pause 的等待队列已建立
      setTimeout(() => opts.onPause?.(runtime), 100);
    }
  });
  const logger = new RunLogger(path.join(config.dirs.artifactsDir, 'logs'));
  const browser = await chromium.launch({ headless: true });

  const orchestrator = new Orchestrator({
    config,
    store,
    runtime,
    logger,
    aiClient: opts.ai ?? null,
    sessionFactory: async () => {
      const context = await browser.newContext();
      const page = await context.newPage();
      return { context, page, close: async () => undefined };
    },
    feedUrl: opts.feedUrl ?? stubs('feed.html'),
    timingOverride: { actionPauseMs: 50, scrollPauseMs: 100 },
  });

  const summary = await orchestrator.run();
  logger.close();
  return { summary, store, browser };
}

test.describe('任务协调器端到端（桩页面）', () => {
  test('阶段 1：只输出候选，不执行任何互动', async () => {
    const { summary, store, browser } = await runOrchestrator({ stage: 1 });
    expect(summary.cardsScanned).toBeGreaterThanOrEqual(3);
    expect(summary.actionsConfirmed).toBe(0);
    expect(summary.cardsSkippedExcluded).toBeGreaterThanOrEqual(1); // 抽奖被排除词拦截
    const actions = store.recentActions(10);
    expect(actions).toHaveLength(0);
    store.close();
    await browser.close();
  });

  test('阶段 2：AI 判定生成草稿，但不执行自动互动', async () => {
    const ai = new StubAI(() => ({
      ...goodDecision(),
      suggested_actions: ['like', 'draft_comment'],
      comment_draft: '这份对比表很有参考价值，已收藏！',
    }));
    const { summary, store, browser } = await runOrchestrator({ stage: 2, ai });
    expect(summary.decisionsMade).toBeGreaterThan(0);
    expect(summary.draftsCreated).toBeGreaterThan(0);
    expect(summary.actionsConfirmed).toBe(0);
    expect(store.listDrafts().length).toBeGreaterThan(0);
    expect(ai.calls.length).toBeGreaterThan(0);
    store.close();
    await browser.close();
  });

  test('阶段 3：按策略执行点赞/收藏并写入审计', async () => {
    const ai = new StubAI(() => goodDecision());
    const { summary, store, browser } = await runOrchestrator({ stage: 3, ai });
    expect(summary.actionsConfirmed).toBeGreaterThanOrEqual(2); // like + favorite 至少各一次
    const actions = store.recentActions(20);
    expect(actions.some((a) => a.action === 'like' && a.outcome === 'confirmed')).toBe(true);
    expect(actions.some((a) => a.action === 'favorite' && a.outcome === 'confirmed')).toBe(true);
    // 排除词卡片不调用 AI
    expect(ai.calls.some((t) => t.includes('抽奖'))).toBe(false);
    store.close();
    await browser.close();
  });

  test('阶段 3：低相关度不执行动作，仅记录判定', async () => {
    const ai = new StubAI(() => ({ ...goodDecision(), relevance_score: 0.3 }));
    const { summary, store, browser } = await runOrchestrator({ stage: 3, ai });
    expect(summary.decisionsMade).toBeGreaterThan(0);
    expect(summary.actionsConfirmed).toBe(0);
    store.close();
    await browser.close();
  });

  test('AI 连续失败达到上限时暂停；停止后任务安全结束', async () => {
    let pauseCount = 0;
    const ai = new StubAI(() => {
      throw new AIError('模拟网络失败', 'network');
    });
    const { summary, store, browser } = await runOrchestrator({
      stage: 2,
      ai,
      maxCards: 5,
      onPause: (runtime) => {
        pauseCount += 1;
        runtime.stop();
      },
    });
    expect(pauseCount).toBeGreaterThan(0);
    expect(summary.actionsConfirmed).toBe(0);
    expect(summary.cardsScanned).toBeGreaterThan(0);
    store.close();
    await browser.close();
  }, { timeout: 30_000 });
});
