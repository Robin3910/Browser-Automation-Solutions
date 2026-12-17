import path from 'node:path';
import fs from 'node:fs';
import type { Page } from 'playwright';
import type { AppConfig } from './config';
import type { AuditStore } from './db';
import { AIClient, AIError, PROMPT_VERSION } from './ai';
import { imageUrlToDataUrl } from './vision';
import { PolicyEngine } from './policy';
import { RuntimeController, StopSignal, handlePageState } from './runtime';
import type { AIDecision, ActionType, FeedCard, RunSummary } from './types';
import { RunLogger, nowIso, postTextHash, truncate } from './utils';
import { openBrowser, gotoFeed, type BrowserSession } from './browser/connector';
import { collectCards, scrollOneScreen } from './browser/feed';
import { detectPageState } from './browser/state';
import { ActionExecutor } from './browser/actions';
import { SEL } from './browser/selectors';
import { buildReport } from './reporter/build';
import type { Reporter } from './reporter/reporter';
import type { ReportRunStatus } from './reporter/schema';

/** 只依赖 submit 接口，便于注入假实现。 */
export type RunReporter = Pick<Reporter, 'submit'>;

export interface OrchestratorDeps {
  config: AppConfig;
  store: AuditStore;
  runtime: RuntimeController;
  logger: RunLogger;
  /** 注入 AI 客户端便于测试 */
  aiClient?: AIClient | null;
  /** 注入浏览器会话（测试用）；默认按配置自行启动 */
  sessionFactory?: () => Promise<BrowserSession>;
  /** 覆盖信息流入口 URL（测试用桩页面） */
  feedUrl?: string;
  /** 覆盖动作间隔/滚动间隔（测试让流程更快） */
  timingOverride?: { actionPauseMs?: number; scrollPauseMs?: number };
  /** 任务结束后向管理后台上报数据（可选） */
  reporter?: RunReporter | null;
  /** 上报时使用的账号标识 */
  account?: { accountId: string; label?: string | null };
}

/**
 * 任务协调器（方案第 4 节流程图中心）：
 * 启动检查 → 信息流循环：滚动 → 采集 → 去重 → AI 判定 → 策略裁决 → 动作 → 审计
 */
export class Orchestrator {
  private readonly policy: PolicyEngine;
  private readonly ai: AIClient | null;
  private readonly summary: RunSummary;
  private consecutiveFailures = 0;
  private aiCallsToday = 0;
  private currentPage: Page | null = null;

  constructor(private readonly deps: OrchestratorDeps) {
    this.policy = new PolicyEngine(deps.config, deps.store);
    this.ai =
      'aiClient' in deps
        ? (deps.aiClient ?? null)
        : this.buildAIClient();
    this.summary = {
      runId: `run-${Date.now()}`,
      cardsScanned: 0,
      cardsSkippedDuplicate: 0,
      cardsSkippedExcluded: 0,
      decisionsMade: 0,
      actionsConfirmed: 0,
      actionsUnknown: 0,
      actionsFailed: 0,
      draftsCreated: 0,
      startedAt: nowIso(),
    };
  }

  private buildAIClient(): AIClient | null {
    if (this.deps.config.task.stage < 2) return null;
    const { ai } = this.deps.config;
    const apiKey = ai.apiKey ?? process.env[ai.apiKeyEnv] ?? '';
    if (!apiKey) {
      this.deps.logger.warn(
        'ai',
        `未配置 AI 密钥（环境变量 ${ai.apiKeyEnv}），阶段 2/3 任务将只做本地筛选`,
      );
      return null;
    }
    return new AIClient({
      baseUrl: ai.baseUrl,
      model: ai.model,
      apiKey,
      timeoutMs: ai.timeoutMs,
      maxRetries: ai.maxRetries,
      extraBody: ai.extraBody,
      sendTemperature: ai.sendTemperature,
      draftMaxLength: ai.draftMaxLength,
      onRequest: () => {
        this.aiCallsToday += 1;
        if (this.aiCallsToday > this.deps.config.ai.dailyCallLimit) {
          throw new AIError('已达 AI 每日调用上限', 'rate_limit');
        }
      },
    });
  }

  get runSummary(): RunSummary {
    return this.summary;
  }

  async run(): Promise<RunSummary> {
    const { config, store, runtime, logger } = this.deps;
    const artifactsDir = path.resolve(config.dirs.artifactsDir, this.summary.runId);
    fs.mkdirSync(artifactsDir, { recursive: true });
    store.saveRun(this.summary.runId, config.task.stage, this.summary, this.summary.startedAt);

    runtime.reset();
    runtime.setState('running');
    logger.info('run', `任务开始：阶段 ${config.task.stage}，兴趣 ${config.task.interestTopics.join('、')}`);

    let closeBrowser: (() => Promise<void>) | null = null;
    try {
      const session = await (this.deps.sessionFactory?.() ?? openBrowser(config));
      closeBrowser = session.close;
      const page = session.page;
      this.currentPage = page;

      // 1) 启动检查：登录态 + 信息流就绪
      await gotoFeed(page, this.deps.feedUrl);
      const initialState = await detectPageState(page);
      if (initialState === 'login' || initialState === 'captcha') {
        await handlePageState(initialState, runtime, (t, m) => logger.warn(t, m));
      }
      if (initialState !== 'feed') {
        logger.warn('start_check', `未识别到信息流（当前状态 ${initialState}），任务结束`);
        return this.finalize('aborted');
      }
      logger.info('start_check', '登录态与信息流检查通过');

      // 2) 信息流主循环
      await this.feedLoop(page, artifactsDir);
      return this.finalize('finished');
    } catch (err) {
      if (err instanceof StopSignal) {
        logger.info('run', '任务已停止');
        return this.finalize('stopped');
      }
      if ((err as Error).message === 'aborted') {
        return this.finalize('stopped');
      }
      logger.error('run', `任务异常: ${(err as Error).message}`);
      await this.captureScreenshot(this.currentPage, artifactsDir, 'error').catch(() => undefined);
      return this.finalize('error');
    } finally {
      await closeBrowser?.().catch(() => undefined);
    }
  }

  private async feedLoop(page: Page, artifactsDir: string): Promise<void> {
    const { config, store, runtime, logger } = this.deps;
    const executor = new ActionExecutor(page, config, (message, data) => logger.action('action', message, data));
    const seenThisRun = new Set<string>();
    let emptyScrolls = 0;
    const actionPauseMs = this.deps.timingOverride?.actionPauseMs ?? config.task.actionPauseMs;
    const scrollPauseMs = this.deps.timingOverride?.scrollPauseMs ?? config.task.scrollPauseMs;

    while (this.summary.cardsScanned < config.task.maxCardsPerSession) {
      runtime.throwIfStopped();
      if (runtime.currentState === 'paused') await runtime.pause(runtime.reason ?? '已暂停');

      await handlePageState(await detectPageState(page), runtime, (t, m) => logger.warn(t, m));

      // 采集当前 DOM 全部卡片（重新获取句柄）
      const collected = await collectCards(page);
      if (collected.failedParses > 0) {
        logger.warn('feed', `本轮 ${collected.failedParses} 张卡片解析失败`);
      }

      // 逐卡处理
      let processedThisRound = 0;
      let newCardsThisRound = 0;
      for (const card of collected.cards) {
        runtime.throwIfStopped();
        if (this.summary.cardsScanned >= config.task.maxCardsPerSession) break;

        const hash = postTextHash(card);
        if (seenThisRun.has(hash)) continue;
        seenThisRun.add(hash);
        newCardsThisRound += 1;

        this.summary.cardsScanned += 1;
        await this.handleCard(page, executor, card, hash, artifactsDir);
        processedThisRound += 1;
        await runtime.sleep(actionPauseMs);
      }

      if (runtime.currentState === 'paused') {
        await runtime.pause(runtime.reason ?? '已暂停');
      }

      if (newCardsThisRound === 0 || processedThisRound === 0) {
        // 没有新卡片：滚动加载下一屏
        emptyScrolls += 1;
        if (emptyScrolls > config.task.maxEmptyScrolls) {
          logger.info('feed', '连续多次滚动无新增内容，任务结束');
          break;
        }
        logger.info('feed', `滚动加载下一屏（${emptyScrolls}/${config.task.maxEmptyScrolls}）`);
        await scrollOneScreen(page, scrollPauseMs);
      } else {
        emptyScrolls = 0;
        await scrollOneScreen(page, scrollPauseMs);
      }
    }

    logger.info('feed', `达到会话卡片上限或信息流尽头，处理结束`);
  }

  private async handleCard(
    page: Page,
    executor: ActionExecutor,
    card: FeedCard,
    hash: string,
    artifactsDir: string,
  ): Promise<void> {
    const { config, store, runtime, logger } = this.deps;

    // 去重（跨任务）
    const isNew = store.registerPost(card, hash);
    if (!isNew) {
      this.summary.cardsSkippedDuplicate += 1;
      return;
    }

    // 本地关键词预筛（不调用 AI）
    const prefilter = this.policy.prefilter(card);
    if (prefilter.blocked) {
      this.summary.cardsSkippedExcluded += 1;
      store.updatePostStatus(hash, 'excluded');
      logger.info('filter', `跳过「${truncate(card.title)}」：${prefilter.reason}`);
      return;
    }

    // 阶段 1：只读探测，输出候选
    if (config.task.stage === 1) {
      logger.info('probe', `候选帖子：${truncate(card.title, 60)} @${card.authorName}`, {
        href: card.noteHref,
      });
      return;
    }

    // AI 判定
    let decision: AIDecision | null = null;
    if (this.ai) {
      try {
        // 多模态：封面图压缩后一起发给模型；失败降级为纯文本
        let image: { url: string } | undefined;
        if (config.ai.enableVision && card.coverUrl) {
          const dataUrl = await page.evaluate(imageUrlToDataUrl, card.coverUrl).catch(() => null);
          if (dataUrl) {
            image = { url: dataUrl };
            logger.info('vision', `封面图已加载并压缩：${(Math.round(dataUrl.length * 0.75) / 1024).toFixed(1)} KB，随标题一起发给模型`);
          } else {
            logger.info('vision', `封面图获取失败，本次仅用标题/摘要判断：${card.coverUrl.slice(0, 80)}`);
          }
        } else if (!config.ai.enableVision) {
          logger.info('vision', '图片识别已关闭，本次仅用文本判断');
        } else {
          logger.info('vision', '该卡片无封面图，本次仅用文本判断');
        }

        const started = Date.now();
        decision = await this.ai.decide(card, config.task.interestTopics, image);
        const elapsed = Date.now() - started;
        this.summary.decisionsMade += 1;
        store.saveDecision(this.summary.runId, hash, config.ai.model, PROMPT_VERSION, decision);
        logger.info('vision', image
          ? `图像分析完成（${elapsed}ms）· 模型识别主题：${decision.topics.join('、') || '无'} · ${decision.reason}`
          : `文本分析完成（${elapsed}ms）· ${decision.reason}`);
        logger.info(
          'decision',
          `「${truncate(card.title, 40)}」相关 ${decision.relevance_score.toFixed(2)} / 置信 ${decision.confidence.toFixed(2)} → ${decision.suggested_actions.join(',') || '无建议'}`,
          { reason: decision.reason, riskFlags: decision.risk_flags },
        );
      } catch (err) {
        if (err instanceof AIError && err.kind === 'rate_limit') {
          logger.warn('ai', 'AI 触发限速/日限额，任务暂停');
          await runtime.pause('AI 触发限速或达到每日上限');
          return;
        }
        this.consecutiveFailures += 1;
        logger.error('ai', `AI 判定失败: ${(err as Error).message}`);
        if (this.consecutiveFailures >= config.task.maxConsecutiveFailures) {
          await this.captureScreenshot(page, artifactsDir, `ai-fail-${hash.slice(0, 8)}`);
          await runtime.pause('AI 连续失败达到上限');
        }
        return;
      }
    } else {
      // 无 AI：阶段 2/3 仅做本地筛选，输出候选清单
      store.updatePostStatus(hash, 'no_ai');
      logger.info('probe', `候选（未配置 AI）：${truncate(card.title, 60)}`);
      return;
    }

    this.consecutiveFailures = 0;

    // 策略裁决
    const verdict = this.policy.evaluate(decision);
    for (const r of verdict.rejected) {
      logger.info('policy', `拒绝 ${r.action}：${r.reason}`);
    }

    // 评论草稿（阶段 2 起）
    if (this.policy.canDraftComment(decision) && decision.comment_draft) {
      store.saveDraft(this.summary.runId, hash, card.title, card.noteHref, decision.comment_draft);
      this.summary.draftsCreated += 1;
      logger.info('draft', `生成评论草稿：「${truncate(decision.comment_draft, 40)}」`);
    }

    if (verdict.approved.length === 0) {
      store.updatePostStatus(hash, 'no_action');
      return;
    }

    // 执行动作：先处理点赞/收藏（信息流卡片上），关注需要进入作者主页
    const cardActions = verdict.approved.filter((a) => a !== 'follow');
    if (cardActions.length > 0) {
      // 重新定位当前卡片（跨轮不缓存句柄）
      const cardLocator = await this.locateCardByHash(page, card);
      if (!cardLocator) {
        logger.warn('action', `无法重新定位卡片「${truncate(card.title, 30)}」，跳过互动`);
        await this.captureScreenshot(page, artifactsDir, `relocate-fail-${hash.slice(0, 8)}`);
        return;
      }
      for (const action of cardActions) {
        await this.executeAction(executor, cardLocator, action, card, hash);
      }
    }
    for (const action of verdict.approved.filter((a) => a === 'follow')) {
      await this.executeFollow(executor, page, card, hash, artifactsDir);
    }
  }

  private async executeAction(
    executor: ActionExecutor,
    cardLocator: import('playwright').Locator,
    action: ActionType,
    card: FeedCard,
    hash: string,
  ): Promise<void> {
    const { runtime, logger, store } = this.deps;
    // 冷却检查：达到则等待（可被停止打断）
    const cooldown = this.policy.cooldownRemaining(action);
    if (cooldown > 0) {
      logger.info('quota', `${action} 冷却中，等待 ${Math.ceil(cooldown / 1000)}s`);
      await runtime.sleep(cooldown);
    }

    const result =
      action === 'like'
        ? await executor.like(cardLocator)
        : await executor.favorite(cardLocator);

    store.saveAction(this.summary.runId, hash, result.action, result.outcome, result.stateBefore, result.stateAfter, result.failureReason);

    if (result.outcome === 'confirmed') {
      this.summary.actionsConfirmed += 1;
      logger.action('action', `${result.action} 已确认：${truncate(card.title, 40)}`);
      // 收藏后处理收藏夹弹窗
      if (result.action === 'favorite') {
        const selected = await executor.selectFavoriteFolder();
        if (!selected) {
          logger.warn('action', '收藏后未找到预设收藏夹或弹窗结构不匹配，任务暂停');
          await runtime.pause('收藏弹窗无法自动选择，请人工检查');
        }
      }
    } else if (result.outcome === 'already') {
      logger.info('action', `${result.action} 已是激活状态，跳过`);
    } else if (result.outcome === 'unknown') {
      this.summary.actionsUnknown += 1;
      logger.warn('action', `${result.action} 结果未知：${result.failureReason ?? '未观察到状态变化'}`);
      await runtime.pause(`${result.action} 结果不确定，请人工确认后恢复`);
    } else {
      this.summary.actionsFailed += 1;
      logger.error('action', `${result.action} 失败：${result.failureReason}`);
    }
  }

  private async executeFollow(
    executor: ActionExecutor,
    page: Page,
    card: FeedCard,
    hash: string,
    artifactsDir: string,
  ): Promise<void> {
    const { runtime, logger, store } = this.deps;
    const cooldown = this.policy.cooldownRemaining('follow');
    if (cooldown > 0) {
      logger.info('quota', `follow 冷却中，等待 ${Math.ceil(cooldown / 1000)}s`);
      await runtime.sleep(cooldown);
    }

    const navigated = await executor.gotoAuthorPage();
    if (!navigated) {
      logger.warn('action', '无法进入作者主页，跳过关注');
      await this.captureScreenshot(page, artifactsDir, `follow-nav-fail-${hash.slice(0, 8)}`);
      return;
    }

    const result = await executor.followOnAuthorPage(card.authorName);
    store.saveAction(this.summary.runId, hash, result.action, result.outcome, result.stateBefore, result.stateAfter, result.failureReason);

    if (result.outcome === 'confirmed') {
      this.summary.actionsConfirmed += 1;
      logger.action('action', `关注已确认：${card.authorName}`);
    } else if (result.outcome === 'already') {
      logger.info('action', `已关注 ${card.authorName}，跳过`);
    } else if (result.outcome === 'unknown') {
      this.summary.actionsUnknown += 1;
      logger.warn('action', `关注结果未知：${result.failureReason ?? '未观察到状态变化'}`);
      await runtime.pause('关注结果不确定，请人工确认后恢复');
    } else {
      this.summary.actionsFailed += 1;
      logger.error('action', `关注失败：${result.failureReason}`);
    }

    await executor.backToFeed();
  }

  /** 根据文本哈希在重新采集的卡片中找到对应元素（重新获取句柄） */
  private async locateCardByHash(page: Page, target: FeedCard): Promise<import('playwright').Locator | null> {
    const cardLocator = page.locator(SEL.card.join(', '));
    const count = await cardLocator.count().catch(() => 0);
    for (let i = 0; i < count; i += 1) {
      const card = cardLocator.nth(i);
      const title = await card.locator(SEL.cardTitle.join(', ')).first().innerText().catch(() => '');
      const author = await card.locator(SEL.cardAuthor.join(', ')).first().innerText().catch(() => '');
      if (title.trim().includes(target.title.slice(0, 20)) && (!target.authorName || author.includes(target.authorName.slice(0, 10)))) {
        return card;
      }
    }
    return null;
  }

  private async captureScreenshot(page: Page | null, dir: string, name: string): Promise<void> {
    if (!page) return;
    const file = path.join(dir, `${name}.png`);
    await page.screenshot({ path: file, fullPage: false }).catch(() => undefined);
    this.deps.logger.info('artifact', `已保存截图 ${path.basename(file)}`);
  }

  private finalize(outcome: 'finished' | 'stopped' | 'error' | 'aborted'): RunSummary {
    const { store, runtime, logger } = this.deps;
    const finished: RunSummary = { ...this.summary, finishedAt: nowIso() };
    store.finishRun(this.summary.runId, finished);
    runtime.setState(outcome === 'error' ? 'error' : 'stopped');
    logger.info(
      'run',
      `任务结束（${outcome}）：扫描 ${finished.cardsScanned}，去重跳过 ${finished.cardsSkippedDuplicate}，排除 ${finished.cardsSkippedExcluded}，判定 ${finished.decisionsMade}，动作确认 ${finished.actionsConfirmed}，未知 ${finished.actionsUnknown}，失败 ${finished.actionsFailed}，草稿 ${finished.draftsCreated}`,
    );
    void this.report(finished, outcome);
    return finished;
  }

  /** 上报到管理后台：失败只记日志，绝不影响任务结果。 */
  private async report(summary: RunSummary, outcome: string): Promise<void> {
    const reporter = this.deps.reporter;
    if (!reporter) return;
    const { config, store, logger } = this.deps;
    const status: ReportRunStatus =
      outcome === 'finished' ? 'finished' : outcome === 'error' ? 'error' : outcome === 'aborted' ? 'aborted' : 'stopped';
    try {
      const report = buildReport({
        store,
        summary,
        status,
        accountId: this.deps.account?.accountId ?? 'acc-01',
        accountLabel: this.deps.account?.label,
        config: config as unknown as Record<string, unknown>,
      });
      const result = await reporter.submit(report);
      if (result.ok) logger.info('report', `运行数据已上报管理后台（${report.actions.length} 条明细）`);
      else logger.warn('report', `上报失败，已存入本地 outbox 待补报：${result.error}`);
    } catch (err) {
      logger.warn('report', `上报过程出错（不影响任务结果）：${(err as Error).message}`);
    }
  }
}
