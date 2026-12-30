/**
 * Background Service Worker：调度、AI 判定、策略裁决与审计。
 * 复用 src/ai.ts（AIClient / DecisionSchema / 提示词）与 src/policy.ts（PolicyEngine）。
 * MV3 约束：每次 alarm 只推进一步，状态存 storage.session，SW 休眠后可恢复。
 */
import { ConfigSchema } from '../../../src/config-schema';
import type { AppConfig } from '../../../src/config-schema';
import { AIClient, AIError, PROMPT_VERSION } from '../../../src/ai';
import { PolicyEngine } from '../../../src/policy';
import { postTextHash, truncate, nowIso, postKeyOf, noteIdFromHref } from '../shared/utils-browser';
import type { AIDecision, ActionType, AppEvent, FeedCard } from '../../../src/types';
import type { AuditPort } from '../shared/audit-port';
import { IDBAuditStore } from '../shared/idb-audit';
import { appendEvent, emptyState, getConfig, getState, saveState, type PersistedState } from '../shared/storage';
import type { CollectCardsResponse, ExtMessage } from '../shared/messages';
import { flush as flushOutbox, submit as submitReport, type ReportingConfig } from '../shared/reporter';
import { pushInteractions, checkRemote } from '../shared/post-sync';
import { handleLeadMessage, onLeadAlarm } from './lead';
import { buildReport } from '../../../src/reporter/build';
import type { ReportRunStatus } from '../../../src/reporter/schema';
import { notifyTask } from '../shared/notifier';

const store: AuditPort = new IDBAuditStore();
const ALARM = 'xhs-step';
let running = false;
/**
 * 带竞态保护的保存：step 持有一份旧 state 快照，期间用户可能点了 stop/pause。
 * 保存前先读 storage，若当前状态已不是 running，说明用户干预过，放弃旧快照写回。
 * 返回 false 表示调用方应立即中止当前步骤。
 */
async function saveStepState(state: PersistedState): Promise<boolean> {
  const current = await getState().catch(() => null);
  if (!current || current.state !== 'running') return false;
  // 用户干预后，保留当前 storage 中的控制字段，只合并业务数据
  await saveState(state);
  return true;
}

function log(state: PersistedState, level: AppEvent['level'], type: string, message: string, data?: Record<string, unknown>): void {
  const event: AppEvent = { at: nowIso(), level, type, message, data };
  // 同步写入内存 state，由调用方随后的 saveState 统一持久化，避免 appendEvent 的读写竞态覆盖
  state.events = [...state.events, event].slice(-150);
  console.log(`[${level}] ${message}`);
}

async function activeTab(): Promise<chrome.tabs.Tab | null> {
  const tabs = await chrome.tabs.query({ url: 'https://www.xiaohongshu.com/*' });
  return tabs.find((t) => t.active) ?? tabs[0] ?? null;
}

async function send<T = unknown>(tabId: number, msg: ExtMessage): Promise<T> {
  return chrome.tabs.sendMessage(tabId, msg) as Promise<T>;
}

/** 通用超时包装（不写状态，用于启动前探测） */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

/** 快速探测类消息的超时：页面状态、采集、滚动等应在数秒内返回 */
const FAST_TIMEOUT_MS = 8000;
/**
 * 动作执行类消息的超时：content script 内会真实点击并轮询确认状态，
 * 一批 like→favorite→follow→comment 串行执行（含 2-4s 动作间隔、每步最长 5s 确认）
 * 很容易超过 8s，因此单独放宽，避免把仍在执行的动作误判为通信失败。
 */
const SLOW_TIMEOUT_MS = 60_000;
const SLOW_MSG_TYPES = new Set<ExtMessage['type']>([
  'EXECUTE_BATCH', 'EXECUTE_ACTION', 'EXECUTE_FOLLOW', 'SELECT_FOLDER', 'PUBLISH_COMMENT',
]);

function timeoutFor(msg: ExtMessage): number {
  return SLOW_MSG_TYPES.has(msg.type) ? SLOW_TIMEOUT_MS : FAST_TIMEOUT_MS;
}

/** 带超时与明确诊断的 content script 消息发送；失败不会静默 */
async function sendC<T = unknown>(state: PersistedState, tabId: number, msg: ExtMessage): Promise<T> {
  const timeoutMs = timeoutFor(msg);
  try {
    return await withTimeout(send<T>(tabId, msg), timeoutMs, `content script 响应超时（${Math.round(timeoutMs / 1000)}s）`);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    const hint = reason.includes('Receiving end does not exist') || reason.includes('Could not establish connection')
      ? '未检测到内容脚本，请刷新小红书标签页后重试'
      : reason;
    await pauseWithNotify(state, `与页面通信失败：${hint}`);
    log(state, 'error', 'content', state.reason);
    await saveStepState(state);
    throw new Error(state.reason);
  }
}

function buildAI(config: Awaited<ReturnType<typeof getConfig>>): AIClient | null {
  if (config.task.stage < 2) return null;
  const key = config.ai.apiKey ?? '';
  // 扩展中无 process.env；密钥由 side panel 输入存 storage.local
  if (!key) return null;
  return new AIClient({
    baseUrl: config.ai.baseUrl,
    model: config.ai.model,
    apiKey: key,
    timeoutMs: config.ai.timeoutMs,
    maxRetries: config.ai.maxRetries,
    extraBody: config.ai.extraBody,
    sendTemperature: config.ai.sendTemperature,
    draftMaxLength: config.ai.draftMaxLength,
  });
}

/** alarm 回调：只执行一个原子步骤 */
export async function step(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const state = await getState();
    if (!state || state.state !== 'running') return;
    const config = await getConfig();
    await (store as IDBAuditStore).refreshCounters();
    const policy = new PolicyEngine(config, store as never);

    const tab = await activeTab();
    if (!tab?.id) {
      log(state, 'warn', 'tab', '未找到小红书标签页，任务暂停');
      await pauseWithNotify(state, '请打开并停留在一个小红书标签页');
      await saveStepState(state);
      return;
    }
    // 顺带补报 outbox 里积压的数据（失败不影响任务）
    void flushReporting().catch(() => undefined);
    // 本次运行首次进入时同步互动记录（补报 + 拉取服务器集合）；服务器不可达只记日志
    if (!state.dedupSynced) {
      state.dedupSynced = true;
      await saveStepState(state);
      await syncInteractionsAtStart(state);
      await saveStepState(state);
    }

    // 0) 页面状态检查：验证码/登录失效 → 暂停
    const { state: pageState } = await sendC<{ state: string }>(state, tab.id, { type: 'DETECT_STATE' });
    if (pageState === 'captcha' || pageState === 'login') {
      log(state, 'warn', 'pause', `页面状态 ${pageState}，任务暂停等待人工处理`);
      await pauseWithNotify(state, pageState === 'captcha' ? '出现安全验证，请人工处理后恢复' : '登录失效，请手动登录后恢复');
      await saveStepState(state);
      return;
    }
    if (pageState !== 'feed' && pageState !== 'detail' && pageState !== 'author_page') {
      // 被导航到消息页/通知页等无关页面：主动返回信息流，而不是原地跳过（否则任务会卡在消息页）
      log(state, 'warn', 'page', `未知页面状态 ${pageState}，返回信息流`);
      await send(tab.id, { type: 'NAVIGATE_BACK' }).catch(() => undefined);
      await saveStepState(state);
      return;
    }

    // ---- 动作状态机：所有互动都在详情页/作者主页执行 ----
    // 1) 作者主页待关注 → 执行关注
    if (pageState === 'author_page' && state.pendingFollow) {
      await handlePendingFollow(state, tab.id);
      return;
    }

  // 2) 当前批次已执行完 → 返回信息流，清空状态
  if (state.activeAction?.done) {
    await send(tab.id, { type: 'NAVIGATE_BACK' }).catch(() => undefined);
    state.activeAction = undefined;
    log(state, 'info', 'nav', '已返回信息流，继续浏览');
    await saveStepState(state);
    return;
  }

  // 3) 有当前批次 → 确保打开详情页，然后一次执行该帖子的全部动作
  if (state.activeAction) {
    // 作者主页关注兜底（详情页没找到关注按钮时进入）
    if (pageState === 'author_page' && state.pendingFollow) {
      await handlePendingFollow(state, tab.id);
      return;
    }
    if (pageState !== 'detail') {
      const href = state.activeAction.noteHref;
      if (!href) {
        log(state, 'warn', 'action', `帖子无链接，跳过批次：「${truncate(state.activeAction.title, 25)}」`);
        state.activeAction = undefined;
        await saveStepState(state);
        return;
      }
      const openResult = await sendC<{ ok: boolean; reason?: string; opened?: boolean }>(state, tab.id, {
        type: 'OPEN_NOTE', href, title: state.activeAction.title,
      });
      if (!openResult.ok) {
        log(state, 'warn', 'nav', `打开帖子失败：${openResult.reason ?? '未知原因'}，跳过批次`);
        state.activeAction = undefined;
        await saveStepState(state);
        return;
      }
      if (openResult.opened !== false) {
        log(state, 'info', 'nav', `已打开帖子详情，准备执行 ${state.activeAction.actions.map((a) => a.action).join('→')}`);
      }
      await saveStepState(state);
      return;
    }
    await executeBatchInDetail(state, config, tab.id);
    return;
  }

  // 4) 没有当前批次但有队列 → 按 cardHash 聚合同一帖子的所有动作
  if (state.pendingActions?.length) {
    const first = state.pendingActions[0]!;
    const batch = state.pendingActions.filter((a) => a.cardHash === first.cardHash);
    state.pendingActions = state.pendingActions.filter((a) => a.cardHash !== first.cardHash);
    // 带 commentText 的条目是自动评论占位（入队时 action 记为 like），这里必须还原成 comment，
    // 否则 executeBatch 永远收不到 comment 动作，评论不会被执行。
    const mapped = batch.map((a) => ({
      action: (a.commentText ? 'comment' : a.action) as 'like' | 'favorite' | 'follow' | 'comment',
      text: a.commentText,
    }));
    // 同一帖子同一动作只执行一次（占位 like 与真实 like 合并）
    const deduped = mapped.filter((a, i) => mapped.findIndex((b) => b.action === a.action) === i);
    state.activeAction = {
      ...first,
      actions: deduped,
    };
    log(state, 'info', 'action', `准备打开帖子执行：${state.activeAction.actions.map((a) => a.action).join('→')}「${truncate(state.activeAction.title, 25)}」`);
    await saveStepState(state);
    return;
  }

    // 5) 不在信息流且无动作 → 返回信息流（详情页浏览完的兜底）
    if (pageState !== 'feed') {
      await send(tab.id, { type: 'NAVIGATE_BACK' }).catch(() => undefined);
      log(state, 'info', 'nav', '已返回信息流');
      await saveStepState(state);
      return;
    }

    // 6) 队列为空 → 采集一轮新卡片
    if (state.queue.length === 0) {
      if (state.summary.cardsScanned >= config.task.maxCardsPerSession) {
        state.state = 'finished';
        log(state, 'info', 'run', `已扫描 ${state.summary.cardsScanned} 张卡片，达到配置数量，任务结束`);
        await saveStepState(state);
        await store.finishRun(state.runId, state.summary);
        await reportRun(state, config, 'finished');
        await pushNotify(state, 'finished', `已扫描 ${state.summary.cardsScanned} 张卡片，达到配置数量`);
        return;
      }
      const result = await sendC<CollectCardsResponse>(state, tab.id, { type: 'COLLECT_CARDS' });
      let newCards = 0;
      for (const card of result.cards) {
        const hash = postTextHash(card);
        if (state.processed.includes(hash)) continue;
        state.processed.push(hash);
        state.queue.push({ cardHash: hash, noteHref: card.noteHref });
        state.cardsCache ??= {};
        state.cardsCache[hash] = card;
        newCards += 1;
      }
      if (newCards === 0) {
        state.emptyScrolls = (state.emptyScrolls ?? 0) + 1;
        const maxEmptyScrolls = config.task.maxEmptyScrolls;
        const diagnosis = `DOM卡片=${result.totalCards}，解析成功=${result.cards.length}，解析失败=${result.failedParses}，新增=${newCards}，页面状态=${result.pageState}`;
        if (state.emptyScrolls >= maxEmptyScrolls) {
          log(state, 'info', 'run', `连续${maxEmptyScrolls}次滚动无新卡片（${diagnosis}），任务结束`);
          state.state = 'finished';
          await saveStepState(state);
          await store.finishRun(state.runId, state.summary);
          await reportRun(state, config, 'finished');
          await pushNotify(state, 'finished', '信息流已无新卡片');
          return;
        }
        log(state, 'info', 'feed', `本屏无新卡片，滚动加载下一屏（${state.emptyScrolls}/${maxEmptyScrolls}）；${diagnosis}`);
        await sendC(state, tab.id, { type: 'SCROLL_ONCE', pauseMs: config.task.scrollPauseMs });
      } else {
        state.emptyScrolls = 0;
      }
      await saveStepState(state);
      return;
    }

    // 2) 队列非空 → 处理队首卡片（一次一步）
    const item = state.queue.shift()!;
    const card = state.cardsCache?.[item.cardHash] as FeedCard | undefined;
    if (!card) { await saveStepState(state); return; }
    state.summary.cardsScanned += 1;
    if (state.summary.cardsScanned >= config.task.maxCardsPerSession) {
      state.state = 'finished';
      log(state, 'info', 'run', `已扫描 ${state.summary.cardsScanned} 张卡片，达到配置数量，任务结束`);
      await saveStepState(state);
      await store.finishRun(state.runId, state.summary);
      await reportRun(state, config, 'finished');
      await pushNotify(state, 'finished', `已扫描 ${state.summary.cardsScanned} 张卡片，达到配置数量`);
      return;
    }
    await saveStepState(state);

    // 跨任务去重：该帖子此前已互动过（本地记录 / 服务器同步集合）→ 整帖跳过，不调 AI
    if (config.dedup.enabled) {
      const postKey = postKeyOf(card, item.cardHash);
      if (await (store as IDBAuditStore).hasInteracted(postKey)) {
        state.summary.cardsSkippedDuplicate += 1;
        log(state, 'info', 'filter', `已互动过，跳过：${truncate(card.title, 30)}`, { postKey });
        await saveStepState(state);
        return;
      }
    }

    const isNew = await store.registerPost(card, item.cardHash);
    if (!isNew) {
      state.summary.cardsSkippedDuplicate += 1;
      log(state, 'info', 'filter', `跳过重复卡片：${truncate(card.title, 30)}`);
      await saveStepState(state);
      return;
    }

    const prefilter = policy.prefilter(card);
    if (prefilter.blocked) {
      state.summary.cardsSkippedExcluded += 1;
      await store.updatePostStatus(item.cardHash, 'excluded');
      log(state, 'info', 'filter', `跳过「${truncate(card.title, 30)}」：${prefilter.reason}`);
      await saveStepState(state);
      return;
    }

    if (config.task.stage === 1) {
      log(state, 'info', 'probe', `候选：${truncate(card.title, 50)} @${card.authorName}`, { href: card.noteHref });
      await saveStepState(state);
      return;
    }

    const ai = buildAI(config);
    if (!ai) {
      log(state, 'warn', 'ai', '未配置 API 密钥，阶段 2/3 无法判定');
      await pauseWithNotify(state, '请在 side panel 配置 API 密钥');
      await saveStepState(state);
      return;
    }

    let decision: AIDecision;
    try {
      // 多模态：先把封面图转成 base64（失败自动降级为纯文本）
      let image: { url: string } | undefined;
      let visionBytes = 0;
      if (config.ai.enableVision && card.coverUrl) {
        const fetched = await send<{ dataUrl: string | null; bytes?: number }>(tab.id, { type: 'FETCH_IMAGE', url: card.coverUrl }).catch(() => null);
        if (fetched?.dataUrl) {
          image = { url: fetched.dataUrl };
          visionBytes = fetched.bytes ?? 0;
          log(state, 'info', 'vision', `封面图已加载并压缩：${(visionBytes / 1024).toFixed(1)} KB，随标题一起发给模型`);
        } else {
          log(state, 'info', 'vision', `封面图获取失败，本次仅用标题/摘要判断：${card.coverUrl.slice(0, 80)}`);
        }
      } else if (!config.ai.enableVision) {
        log(state, 'info', 'vision', '图片识别已关闭，本次仅用文本判断');
      } else {
        log(state, 'info', 'vision', '该卡片无封面图，本次仅用文本判断');
      }

      const started = Date.now();
      decision = await ai.decide(card, config.task.interestTopics, image);
      const elapsed = Date.now() - started;
      state.summary.decisionsMade += 1;
      await store.saveDecision(state.runId, item.cardHash, config.ai.model, PROMPT_VERSION, decision);
      log(state, 'info', 'vision', image
        ? `图像分析完成（${elapsed}ms）· 模型识别主题：${decision.topics.join('、') || '无'} · ${decision.reason}`
        : `文本分析完成（${elapsed}ms）· ${decision.reason}`);
      log(state, 'info', 'decision', `「${truncate(card.title, 30)}」相关 ${decision.relevance_score.toFixed(2)} / 置信 ${decision.confidence.toFixed(2)} → ${decision.suggested_actions.join(',') || '无'}`);
      // 判定结果与日志必须立即落盘，否则 panel 刷新看不到 analysis/decision 事件，
      // decisionsMade 统计也会丢失；后续步骤保存时会读取最新状态。
      await saveStepState(state);
    } catch (err) {
      if (err instanceof AIError && err.kind === 'rate_limit') {
        await pauseWithNotify(state, 'AI 触发限速或日限额');
      }
      log(state, 'error', 'ai', `AI 判定失败：${(err as Error).message}`);
      await saveStepState(state);
      return;
    }

    const verdict = policy.evaluate(decision);
    for (const r of verdict.rejected) {
      log(state, 'info', 'policy', `拒绝 ${r.action}：${r.reason}`);
    }

    if (policy.canDraftComment(decision) && decision.comment_draft) {
      await store.saveDraft(state.runId, item.cardHash, card.title, card.noteHref, decision.comment_draft);
      state.summary.draftsCreated += 1;
      log(state, 'info', 'draft', `生成草稿：${truncate(decision.comment_draft, 40)}`);
    }

    // 动作入队：like/favorite/follow 都会打开详情页后执行
    state.pendingActions ??= [];
    state.pendingActions.push(...verdict.approved.map((action) => ({
      action, cardHash: item.cardHash, title: card.title,
      authorName: card.authorName, authorHref: card.authorHref, noteHref: card.noteHref, noteId: card.noteId ?? null,
    })));

    // 自动发布评论（显式开关）：放在互动动作之后，避免评论失败阻塞点赞/收藏/关注
    if (config.ai.autoComment && config.task.stage === 3 && card.noteHref && policy.canDraftComment(decision) && decision.comment_draft) {
      state.pendingActions.push({
        action: 'like', // 占位：执行时以 commentText 判定为评论动作
        cardHash: item.cardHash, title: card.title,
        authorName: card.authorName, authorHref: card.authorHref, noteHref: card.noteHref, noteId: card.noteId ?? null,
        commentText: decision.comment_draft,
      });
      log(state, 'warn', 'comment', '自动评论已开启：将打开帖子详情页发布评论（请确认平台政策允许）');
    }

    if (state.pendingActions.length) {
      // 队列变更必须立即落盘，否则 SW 休眠/下一步重新读 state 时动作会丢失
      log(state, 'info', 'action', `已入队动作：${state.pendingActions.map((a) => a.commentText ? 'comment' : a.action).join('、')}`);
      await saveStepState(state);
    }
  } catch (err) {
    // 任何未预期异常都必须可见，绝不静默卡死
    const reason = err instanceof Error ? err.message : String(err);
    const state = await getState().catch(() => null);
    if (state && state.state === 'running') {
      await pauseWithNotify(state, `执行异常：${reason}`);
      log(state, 'error', 'run', state.reason);
      await saveStepState(state).catch(() => undefined);
    }
    console.error('[step] 未捕获异常', err);
  } finally {
    running = false;
    // SW 仍存活时自调度下一步（用配置里的节奏），alarm 作为休眠后的兜底恢复
    const latest = await getState().catch(() => null);
    const cfg = await getConfig().catch(() => null);
    if (latest?.state === 'running' && cfg) {
      const delay = Math.max(500, cfg.task.actionPauseMs);
      setTimeout(() => { void step(); }, delay);
    }
  }
}

/**
 * 在同一次详情会话内执行该帖子的全部动作。
 * content script 按 like → favorite → follow → comment 顺序执行；任一步都不关闭弹窗。
 */
async function executeBatchInDetail(state: PersistedState, config: Awaited<ReturnType<typeof getConfig>>, tabId: number): Promise<void> {
  const task = state.activeAction;
  if (!task) return;
  const actions = task.actions?.length
    ? task.actions
    : [{ action: (task.commentText ? 'comment' : task.action) as 'like' | 'favorite' | 'follow' | 'comment', text: task.commentText }];

  // 点赞/收藏不再做动作级冷却；卡片间隔由 config.task.actionPauseMs 在步骤调度处控制
  const pending = actions;

  const result = await sendC<{
    results: Array<{ action: string; result: { outcome?: string; stateBefore?: string | null; stateAfter?: string | null; failureReason?: string; diag?: string; ok?: boolean; reason?: string } }>;
  }>(state, tabId, {
    type: 'EXECUTE_BATCH', actions: pending, title: task.title, authorName: task.authorName,
    comment: config.ai.autoComment && config.task.stage === 3,
  }).catch(async (err) => {
    // 执行过程中卡住/通信失败：默认暂停等待人工处理；开启「出错跳过」时丢弃该帖子继续
    if (config.task.skipOnFailure) {
      log(state, 'warn', 'action', `批次执行异常，已开启「出错跳过」：跳过该帖子继续（${err instanceof Error ? err.message : String(err)}）`);
      // sendC 失败时会置为 paused，这里恢复运行并结束当前批次
      state.state = 'running';
      state.reason = undefined;
      state.activeAction!.done = true;
      await saveStepState(state);
      return { results: [] };
    }
    throw err;
  });

  for (const item of result.results ?? []) {
    const action = item.action;
    const r = item.result ?? {};
    if (action === 'comment') {
      if (r.ok) {
        state.summary.commentsPublished += 1;
        await store.saveComment(state.runId, task.cardHash, 'confirmed');
        log(state, 'action', 'comment', `评论已发布：${truncate(pending.find((a) => a.action === 'comment')?.text ?? '', 30)}`);
      } else {
        log(state, 'error', 'comment', `评论发布失败：${r.reason ?? '未知原因'}`);
        if (config.task.skipOnFailure) {
          log(state, 'warn', 'comment', '已开启「出错跳过」：跳过该帖子继续执行');
        } else {
          await pauseWithNotify(state, `自动评论失败：${r.reason ?? '未知原因'}，请人工检查后恢复`);
        }
      }
      continue;
    }

    if (action === 'follow') {
      const outcome = r.outcome ?? 'failed';
      if (outcome === 'confirmed') {
        state.summary.actionsConfirmed += 1;
        state.summary.followConfirmed += 1;
        log(state, 'action', 'follow', `关注成功${r.diag ? ` · ${r.diag}` : ''}`);
      } else if (outcome === 'unknown') {
        state.summary.actionsUnknown += 1;
        log(state, 'warn', 'follow', '关注结果不确定，请人工确认');
  } else if (outcome !== 'already') {
    // 按钮与点赞同屏；失败只记录，绝不跳到作者主页再找
    log(state, 'warn', 'action', `关注失败：${r.failureReason ?? '未知原因'}`);
  }
      await store.saveAction(state.runId, task.cardHash, 'follow', outcome as never, null, null, r.failureReason);
      await saveStepState(state);
      continue;
    }

    // like / favorite
    const outcome = r.outcome ?? 'failed';
    await store.saveAction(state.runId, task.cardHash, action as never, outcome as never, r.stateBefore ?? null, r.stateAfter ?? null, r.failureReason);
    log(state, outcome === 'confirmed' ? 'action' : 'warn', 'action',
      `${action} 执行结果=${outcome} 前=${r.stateBefore ?? '?'} 后=${r.stateAfter ?? '?'}${r.diag ? ` · ${r.diag}` : ''}`);
    if (outcome === 'confirmed') {
      state.summary.actionsConfirmed += 1;
      if (action === 'like') state.summary.likeConfirmed += 1;
      else if (action === 'favorite') state.summary.favoriteConfirmed += 1;
      if (action === 'favorite') {
            const selected = await sendC<{ ok: boolean }>(state, tabId, { type: 'SELECT_FOLDER', folder: config.task.favoriteFolder });
            if (selected.ok) {
              log(state, 'info', 'favorite', `已选择收藏夹「${config.task.favoriteFolder}」`);
            } else {
              // 新版收藏可能直接成功且不弹收藏夹，或弹窗已自动关闭：这是可选步骤，不阻断任务
              log(state, 'info', 'favorite', '未出现可选择的收藏夹弹窗，收藏已完成');
            }
      }
    } else if (outcome === 'unknown') {
      state.summary.actionsUnknown += 1;
      if (config.task.skipOnFailure) {
        log(state, 'warn', 'action', `${action} 结果未知，已开启「出错跳过」：跳过该帖子继续`);
      } else {
        await pauseWithNotify(state, `${action} 结果不确定，请人工确认后恢复`);
        log(state, 'warn', 'action', `${action} 结果未知，任务暂停`);
      }
    } else if (outcome === 'failed') {
      state.summary.actionsFailed += 1;
      log(state, 'error', 'action', `${action} 失败：${r.failureReason}`);
      if (config.task.skipOnFailure) log(state, 'warn', 'action', '已开启「出错跳过」：跳过该帖子继续执行');
    }
    await saveStepState(state);
  }

  state.activeAction.done = true;
  // 跨任务去重：本批次有成功（含已存在）的互动就记录帖子唯一 ID，并尽力同步服务器
  await recordBatchInteraction(state, task, result.results ?? []);
  log(state, 'info', 'action', `批次执行完成：${actions.map((a) => a.action).join('→')}「${truncate(task.title, 25)}」`);
  await saveStepState(state);
}

/** 合并本批次成功动作，写入本地互动记录；服务器不可达时只保留本地记录，不影响任务 */
async function recordBatchInteraction(
  state: PersistedState,
  task: NonNullable<PersistedState['activeAction']>,
  results: Array<{ action: string; result: { outcome?: string; ok?: boolean } }>,
): Promise<void> {
  const done: Record<string, boolean> = {};
  for (const item of results) {
    const r = item.result ?? {};
    if (item.action === 'comment') {
      if (r.ok) done.comment = true;
    } else if (r.outcome === 'confirmed' || r.outcome === 'already') {
      done[item.action] = true;
    }
  }
  if (!Object.keys(done).length) return;
  try {
    const postKey = postKeyOf({ noteHref: task.noteHref, noteId: task.noteId ?? noteIdFromHref(task.noteHref) }, task.cardHash);
    const record = await (store as IDBAuditStore).recordPostInteraction({
      postKey, noteId: task.noteId ?? noteIdFromHref(task.noteHref), title: task.title,
      authorName: task.authorName, noteHref: task.noteHref, actions: done,
    });
    log(state, 'info', 'dedup', `已记录互动：${postKey}（${Object.keys(done).join('/')}）`);
    const config = await getConfig();
    if (config.dedup.enabled) {
      const rc = reportingConfig(config);
      if (rc) {
        const pushed = await pushInteractions(rc, [record], config.dedup.endpoint || undefined);
        if (pushed.ok) {
          await (store as IDBAuditStore).markInteractionSynced(postKey);
          log(state, 'info', 'dedup', '互动记录已同步到服务器');
        } else {
          log(state, 'warn', 'dedup', `互动记录同步失败（保留本地记录，下次任务开始补报）：${pushed.error ?? '未知错误'}`);
        }
      }
    }
  } catch (err) {
    log(state, 'warn', 'dedup', `互动记录写入失败（不影响任务）：${(err as Error).message}`);
  }
}

function reportingConfig(config: AppConfig): ReportingConfig | null {
  const { reporting } = config;
  if (!reporting.endpoint || !reporting.token) return null;
  return {
    endpoint: reporting.endpoint,
    token: reporting.token,
    accountId: reporting.accountId,
    accountLabel: reporting.accountLabel,
    deviceName: reporting.deviceName,
    timeoutMs: reporting.timeoutMs,
  };
}

/** 把一次运行上报到管理后台；失败进 outbox，不影响任务本身。全程写入运行日志。 */
async function reportRun(state: PersistedState, config: AppConfig, status: ReportRunStatus): Promise<void> {
  const rc = reportingConfig(config);
  if (!rc) {
    log(state, 'info', 'report', '未配置上报地址或 token，跳过数据上报');
    return;
  }
  try {
    const rows = (await store.listActionsByRun?.(state.runId)) ?? [];
    const report = buildReport({
      actionRows: rows,
      summary: { ...state.summary, runId: state.runId, startedAt: state.startedAt, finishedAt: new Date().toISOString() },
      status,
      accountId: rc.accountId,
      accountLabel: rc.accountLabel || null,
      deviceName: rc.deviceName || null,
      config: config as unknown as Record<string, unknown>,
      client: { type: 'extension', version: chrome.runtime.getManifest?.().version ?? '0.1.0' },
    });
    const counts = report.actionCounts;
    const okCount = (c: { confirmed: number; already: number }) => c.confirmed + c.already;
    const detail = [
      `runId=${report.runId}`,
      `状态=${report.status}`,
      `账号=${report.account.accountId}`,
      `明细 ${report.actions.length} 条`,
      `点赞 ${okCount(counts.like)}（确认 ${counts.like.confirmed}/已存在 ${counts.like.already}/失败 ${counts.like.failed}）`,
      `收藏 ${okCount(counts.favorite)}（确认 ${counts.favorite.confirmed}/已存在 ${counts.favorite.already}/失败 ${counts.favorite.failed}）`,
      `关注 ${okCount(counts.follow)}（确认 ${counts.follow.confirmed}/已存在 ${counts.follow.already}/失败 ${counts.follow.failed}）`,
      `评论草稿 ${counts.comment.drafted}/已发布 ${counts.comment.published}`,
    ].join(' · ');
    log(state, 'info', 'report', `准备上报到 ${rc.endpoint}：${detail}`);
    const result = await submitReport(rc, report);
    if (result.ok) {
      log(state, 'info', 'report', `上报成功（HTTP ${result.status ?? 200}）：后台已记录 runId=${report.runId}`);
    } else {
      log(state, 'warn', 'report', `上报失败：${result.error ?? '未知错误'}；数据已存入本地 outbox，稍后自动补报`);
    }
  } catch (err) {
    log(state, 'error', 'report', `上报过程出错（不影响任务结果）：${(err as Error).message}`);
  }
  // reportRun 的日志随 state 一起持久化
  await saveState(state);
}

async function flushReporting(): Promise<void> {
  const rc = reportingConfig(await getConfig());
  if (!rc) return;
  await flushOutbox(rc);
}

/**
 * 任务开始前同步一次互动记录：
 * 1) 把上次没同步成功的记录补报上去；
 * 2) 拉取服务器已互动集合合并到本地（跨设备去重）。
 * 服务器不可达时只记日志，任务照常开始（本地记录仍然生效）。
 */
async function syncInteractionsAtStart(state: PersistedState): Promise<void> {
  try {
    const config = await getConfig();
    if (!config.dedup.enabled) return;
    const rc = reportingConfig(config);
    if (!rc) return;
    const endpoint = config.dedup.endpoint || undefined;
    const unsynced = await (store as IDBAuditStore).listUnsyncedInteractions();
    if (unsynced.length) {
      const pushed = await pushInteractions(rc, unsynced, endpoint);
      if (pushed.ok) {
        for (const record of unsynced) await (store as IDBAuditStore).markInteractionSynced(record.postKey);
        log(state, 'info', 'dedup', `补报 ${unsynced.length} 条未同步互动记录`);
      } else {
        log(state, 'warn', 'dedup', `补报互动记录失败（不影响任务）：${pushed.error ?? '未知错误'}`);
      }
    }
    // 拉取服务器已互动集合：用队列里待处理卡片的 postKey 查询，命中后本地直接跳过
    const keys = state.queue
      .map((q) => postKeyOf({ noteHref: q.noteHref }, q.cardHash))
      .slice(0, 500);
    if (keys.length) {
      const remote = await checkRemote(rc, keys, endpoint);
      if (remote.ok && remote.done && Object.keys(remote.done).length) {
        const added = await (store as IDBAuditStore).mergeRemoteInteractions(remote.done);
        log(state, 'info', 'dedup', `服务器已有 ${Object.keys(remote.done).length} 个帖子互动记录，本地新增 ${added} 条`);
      } else if (!remote.ok) {
        log(state, 'warn', 'dedup', `拉取服务器互动记录失败，本轮只按本地去重：${remote.error ?? '未知错误'}`);
      }
    }
  } catch (err) {
    log(state, 'warn', 'dedup', `互动记录同步出错（不影响任务）：${(err as Error).message}`);
  }
}

/** 任务统计摘要（推送用） */
function summaryForNotify(state: PersistedState): Record<string, number> {
  const s = state.summary;
  return {
    扫描: s.cardsScanned, 判定: s.decisionsMade,
    点赞: s.likeConfirmed, 收藏: s.favoriteConfirmed, 关注: s.followConfirmed,
    评论: s.commentsPublished, 未知: s.actionsUnknown, 失败: s.actionsFailed,
  };
}

/**
 * 推送任务状态变化：完成 / 停止 / 卡住暂停 / 异常。
 * 失败只记日志，绝不影响任务本身；同一运行同一原因只推一次。
 */
async function pushNotify(state: PersistedState, status: 'finished' | 'stopped' | 'paused' | 'error', reason?: string): Promise<void> {
  try {
    const config = await getConfig();
    const result = await notifyTask(config, {
      runId: state.runId,
      taskLabel: '信息流互动任务',
      status,
      reason,
      stats: summaryForNotify(state),
      accountLabel: config.reporting.accountLabel || undefined,
    });
    if (result.ok) log(state, 'info', 'notify', '企业微信推送成功');
    else if (!result.skipped) log(state, 'warn', 'notify', `企业微信推送失败：${result.error}`);
  } catch (err) {
    log(state, 'warn', 'notify', `企业微信推送出错：${(err as Error).message}`);
  }
}

/** 设为暂停并推送通知（所有"卡住"路径统一走这里） */
async function pauseWithNotify(state: PersistedState, reason: string): Promise<void> {
  state.state = 'paused';
  state.reason = reason;
  await pushNotify(state, 'paused', reason);
}

/** 在作者主页时优先处理待关注任务 */
async function handlePendingFollow(state: PersistedState, tabId: number): Promise<boolean> {
  if (!state.pendingFollow) return false;
  const result = await sendC<{ outcome: string; failureReason?: string }>(state, tabId, { type: 'EXECUTE_FOLLOW', name: state.pendingFollow.name });
  const cardHash = state.pendingFollow.cardHash;
  await store.saveAction(state.runId, cardHash, 'follow', result.outcome as never, null, null, result.failureReason);
  if (result.outcome === 'confirmed') {
    state.summary.actionsConfirmed += 1;
    state.summary.followConfirmed += 1;
  }
  if (result.outcome === 'unknown') {
    state.summary.actionsUnknown += 1;
    await pauseWithNotify(state, '关注结果不确定，请人工确认后恢复');
  }
  state.pendingFollow = undefined;
  // 返回信息流
  await send(tabId, { type: 'NAVIGATE_BACK' });
  await saveState(state);
  return true;
}

// ---- 扩展事件注册 ----

chrome.runtime.onInstalled.addListener(() => {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  void chrome.alarms.create(ALARM, { periodInMinutes: 0.5 }); // MV3 最小 30s
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) void step();
  onLeadAlarm(alarm);
});

chrome.runtime.onStartup.addListener(() => {
  void chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
});

chrome.runtime.onMessage.addListener((msg: ExtMessage, _sender, sendResponse) => {
  void (async () => {
    try {
      switch (msg.type) {
        case 'GET_STATUS': {
          const state = await getState();
          const tab = await activeTab();
          sendResponse({
            state: state?.state ?? 'idle',
            reason: state?.reason,
            stage: state?.stage ?? 0,
            summary: state?.summary ?? {},
            totals: await store.totalsByAction(),
            events: state?.events ?? [],
            tabActive: Boolean(tab?.active),
          });
          break;
        }
        case 'GET_CONFIG':
          sendResponse(await getConfig());
          break;
        case 'LIST_ACCOUNTS': {
          // 从管理后台拉取已有账号列表，侧边栏只需选择当前账号
          const config = await getConfig();
          try {
            const response = await fetch(`${config.reporting.endpoint.replace(/\/$/, '')}/api/v1/accounts`, {
              headers: { Authorization: `Bearer ${config.reporting.token}` },
            });
            if (!response.ok) { sendResponse({ ok: false, error: `HTTP ${response.status}`, accounts: [] }); break; }
            const data = (await response.json()) as { items?: Array<{ id: string; label: string }> };
            sendResponse({ ok: true, accounts: (data.items ?? []).map((a) => ({ id: String(a.id), label: String(a.label) })) });
          } catch (err) {
            sendResponse({ ok: false, error: (err as Error).message, accounts: [] });
          }
          break;
        }
        case 'SET_CONFIG': {
          const config = await getConfig();
          const patch = msg.config as Partial<AppConfig>;
          // 深合并：只覆盖用户修改的字段，保留其他既有设置（含密钥、阈值、配额等）
          const merged = {
            ...config,
            browser: { ...config.browser, ...(patch.browser ?? {}) },
            task: { ...config.task, ...(patch.task ?? {}) },
            ai: { ...config.ai, ...(patch.ai ?? {}) },
            thresholds: { ...config.thresholds, ...(patch.thresholds ?? {}) },
            actions: {
              like: { ...config.actions.like, ...(patch.actions?.like ?? {}) },
              favorite: { ...config.actions.favorite, ...(patch.actions?.favorite ?? {}) },
              follow: { ...config.actions.follow, ...(patch.actions?.follow ?? {}) },
              comment: { ...config.actions.comment, ...(patch.actions?.comment ?? {}) },
            },
            server: { ...config.server, ...(patch.server ?? {}) },
            dirs: { ...config.dirs, ...(patch.dirs ?? {}) },
            reporting: { ...config.reporting, ...(patch.reporting ?? {}) },
          };
          const validated = ConfigSchema.parse(merged);
          await chrome.storage.local.set({ config: validated });
          sendResponse({ ok: true, config: validated });
          break;
        }
        case 'START_RUN': {
          const config = await getConfig();
          // 启动前先探测内容脚本：扩展重载后旧标签页不会自动注入，这是"开始后不动"最常见原因
          const tab = await activeTab();
          if (!tab?.id) {
            sendResponse({ ok: false, reason: '未找到小红书标签页，请先打开并登录' });
            break;
          }
          try {
            await withTimeout(send(tab.id, { type: 'PING' }), 3000, '内容脚本响应超时');
          } catch {
            sendResponse({ ok: false, reason: '未检测到内容脚本，请刷新小红书标签页后再启动（扩展刚安装/更新时需要）' });
            break;
          }
          const state = emptyState(config.task.stage);
          state.state = 'running';
          log(state, 'info', 'run', `任务开始：阶段 ${config.task.stage} · 兴趣 ${config.task.interestTopics.join('、')}`);
          await saveState(state);
          await store.saveRun(state.runId, config.task.stage, state.summary, state.startedAt);
          await chrome.alarms.create(ALARM, { periodInMinutes: 0.5 });
          // 立即推进一步，不让用户对着"running"干等 30 秒
          await step().catch(() => undefined);
          const latest = await getState();
          sendResponse({ ok: true, state: latest?.state, reason: latest?.reason });
          break;
        }
        case 'PAUSE_RUN': {
          const state = await getState();
          if (state && state.state === 'running') {
            state.state = 'paused'; state.reason = '用户暂停';
            await saveState(state);
          }
          sendResponse({ ok: true });
          break;
        }
        case 'RESUME_RUN': {
          const state = await getState();
          if (state && state.state === 'paused') {
            state.state = 'running'; state.reason = undefined;
            // 不重试上一次点击：只清空待执行动作队列
            state.pendingActions = [];
            state.activeAction = undefined;
            log(state, 'info', 'run', '任务已恢复');
            await saveState(state);
            await step();
          }
          sendResponse({ ok: true });
          break;
        }
        case 'STOP_RUN': {
          const state = await getState();
          if (state) {
            state.state = 'stopped';
            state.pendingActions = [];
            state.activeAction = undefined;
            state.queue = [];
            await saveState(state);
            await store.finishRun(state.runId, state.summary);
            await reportRun(state, await getConfig(), 'stopped');
            await pushNotify(state, 'stopped', '用户手动停止');
          }
          sendResponse({ ok: true });
          break;
        }
        case 'LIST_DRAFTS':
          sendResponse({ drafts: await store.listDrafts() });
          break;
        case 'MARK_DRAFT':
          await store.setDraftStatus(msg.id, msg.status);
          sendResponse({ ok: true });
          break;
        case 'EXPORT_AUDIT':
          sendResponse({ json: await (store as IDBAuditStore).exportJson() });
          break;
        case 'NOTIFY_TEST': {
          const config = await getConfig();
          if (!config.notify.webhookUrl) { sendResponse({ ok: false, error: '请先填写 webhook 地址' }); break; }
          const result = await notifyTask(config, {
            runId: `test-${Date.now()}`, taskLabel: '测试消息', status: 'finished',
            reason: '这是一条测试推送，收到说明 webhook 配置正确', stats: { 测试: 'OK' },
            accountLabel: config.reporting.accountLabel || undefined,
          });
          sendResponse(result);
          break;
        }
        case 'TICK':
          await step();
          sendResponse({ ok: true });
          break;
        default: {
          const handled = await handleLeadMessage(msg, sendResponse);
          if (!handled) sendResponse({ ok: false });
        }
      }
    } catch (err) {
      sendResponse({ ok: false, error: (err as Error).message });
    }
  })();
  return true;
});
