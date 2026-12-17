/** Side Panel 控制台脚本 */
import type { ExtMessage } from '../shared/messages';
import type { AppConfig } from '../../../src/config-schema';
import { EXT_DEFAULT_TOPICS } from '../shared/storage';
import type { AppEvent } from '../../../src/types';

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const input = (id: string) => $(id) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function send<T = unknown>(msg: ExtMessage): Promise<T> {
  return chrome.runtime.sendMessage(msg) as Promise<T>;
}

/** 日志跟随状态：用户手动上翻后暂停自动滚动，点「回到底部」恢复 */
let userScrolledUp = false;

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
}

let configLoaded = false;

/** 阈值必须落在 0-1；空值回退默认 */
function clamp01(raw: string, fallback: number): number {
  const n = Number(raw);
  if (raw.trim() === '' || Number.isNaN(n)) return fallback;
  return Math.min(1, Math.max(0, n));
}

/** 每日上限必须为非负整数；空值回退默认 */
function clampLimit(raw: string, fallback: number): number {
  const n = Number(raw);
  if (raw.trim() === '' || Number.isNaN(n)) return fallback;
  return Math.max(0, Math.round(n));
}

/** 草稿长度钳制在 schema 允许的 5-200 之间 */
function clampLength(raw: string, fallback: number): number {
  const n = Number(raw);
  if (raw.trim() === '' || Number.isNaN(n)) return fallback;
  return Math.min(200, Math.max(5, Math.round(n)));
}

async function refresh(): Promise<void> {
  const status = await send<{ state: string; reason?: string; stage: number; summary: Record<string, number>; totals?: Record<string, number>; events: AppEvent[]; tabActive: boolean }>({ type: 'GET_STATUS' });
  const badge = $('state');
  badge.textContent = status.state;
  badge.className = `badge ${status.state}`;

  const running = status.state === 'running' || status.state === 'paused';
  ($('run') as HTMLButtonElement).disabled = running;
  ($('pause') as HTMLButtonElement).disabled = status.state !== 'running';
  ($('resume') as HTMLButtonElement).disabled = status.state !== 'paused';
  ($('stop') as HTMLButtonElement).disabled = !running;

  const reason = $('reason');
  if (status.state === 'paused' && status.reason) {
    reason.style.display = 'block';
    reason.textContent = `暂停原因：${status.reason}`;
  } else reason.style.display = 'none';

  $('tabHint').innerHTML = status.tabActive
    ? '<span class="muted">✓ 检测到小红书标签页，请保持可见</span>'
    : '<span class="warn-text">⚠ 未检测到小红书标签页，请先打开并登录</span>';

  const s = status.summary;
  const fields: Array<[string, number | undefined]> = [
    ['扫描', s.cardsScanned], ['去重', s.cardsSkippedDuplicate], ['排除', s.cardsSkippedExcluded], ['判定', s.decisionsMade],
    ['点赞', s.likeConfirmed], ['收藏', s.favoriteConfirmed], ['关注', s.followConfirmed],
    ['确认', s.actionsConfirmed], ['未知', s.actionsUnknown], ['失败', s.actionsFailed], ['草稿', s.draftsCreated],
    ['评论', s.commentsPublished],
  ];
  $('stats').innerHTML = fields.map(([k, v]) => `<div>${k}<b>${v ?? 0}</b></div>`).join('');

  // 历史累计（跨任务，来自审计库）
  const t = status.totals ?? {};
  const totalFields: Array<[string, number | undefined]> = [
    ['点赞', t.like], ['收藏', t.favorite], ['关注', t.follow], ['评论', t.comment],
  ];
  $('totals').innerHTML = totalFields.map(([k, v]) => `<div>${k}<b>${v ?? 0}</b></div>`).join('');

  // 日志滚动：仅在用户没有主动上翻时自动跟随底部；改 innerHTML 会重置 scrollTop，需手动恢复
  const ev = $('events');
  const prevScrollTop = ev.scrollTop;
  const prevScrollHeight = ev.scrollHeight;
  const wasAtBottom = prevScrollTop + ev.clientHeight >= prevScrollHeight - 24;
  const follow = (input('autoScroll') as HTMLInputElement).checked && !userScrolledUp;
  ev.innerHTML = status.events.slice(-80).map((e) =>
    `<div class="lv-${e.level}">${(e.at || '').slice(11, 19)} ${escapeHtml(e.message)}</div>`,
  ).join('');
  if (follow && wasAtBottom) ev.scrollTop = ev.scrollHeight;
  else ev.scrollTop = prevScrollTop;
  $('followHint').textContent = (input('autoScroll') as HTMLInputElement).checked
    ? (userScrolledUp || !wasAtBottom ? '· 已暂停跟随（点「回到底部」继续）' : '· 跟随中')
    : '· 已固定';

  if (!configLoaded) await loadConfig();
  await refreshDrafts();
}

/** 加载后台已有账号，填充下拉框；当前账号自动选中 */
async function refreshAccounts(config?: AppConfig): Promise<void> {
  const cfg = config ?? await send<AppConfig>({ type: 'GET_CONFIG' });
  const select = input('reportAccountSelect') as HTMLSelectElement;
  const result = await send<{ ok: boolean; accounts: Array<{ id: string; label: string }> }>({ type: 'LIST_ACCOUNTS' });
  const accounts = result.accounts ?? [];
  // 当前账号不在列表中也保留一项，避免下拉框把已保存的值吞掉
  if (cfg.reporting.accountId && !accounts.some((a) => a.id === cfg.reporting.accountId)) {
    accounts.unshift({ id: cfg.reporting.accountId, label: cfg.reporting.accountLabel || cfg.reporting.accountId });
  }
  select.innerHTML = accounts.length
    ? accounts.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.label)}（${escapeHtml(a.id)}）</option>`).join('')
    : '<option value="">后台暂无账号</option>';
  select.value = cfg.reporting.accountId;
}

async function loadConfig(): Promise<void> {
  const config = await send<AppConfig>({ type: 'GET_CONFIG' });
  input('stage').value = String(config.task.stage);
  (input('maxCards') as HTMLInputElement).value = String(config.task.maxCardsPerSession);
  (input('actionPauseMs') as HTMLInputElement).value = String(config.task.actionPauseMs);
  (input('skipOnFailure') as HTMLInputElement).checked = config.task.skipOnFailure;
  (input('enableLike') as HTMLInputElement).checked = config.actions.like.enabled;
  (input('enableFavorite') as HTMLInputElement).checked = config.actions.favorite.enabled;
  (input('enableFollow') as HTMLInputElement).checked = config.actions.follow.enabled;
  (input('autoComment') as HTMLInputElement).checked = config.ai.autoComment;
  (input('enableVision') as HTMLInputElement).checked = config.ai.enableVision;
  input('topics').value = config.task.interestTopics.join('，');
  input('exclude').value = config.task.excludeKeywords.join('，');
  input('model').value = config.ai.model;
  input('apiKey').value = config.ai.apiKey ?? '';
  input('reportEndpoint').value = config.reporting.endpoint;
  input('reportToken').value = config.reporting.token;
  input('reportAccountId').value = config.reporting.accountId;
  input('reportAccountLabel').value = config.reporting.accountLabel;
  await refreshAccounts(config);
  input('notifyWebhook').value = config.notify.webhookUrl;
  (input('notifyFinished') as HTMLInputElement).checked = config.notify.onFinished;
  (input('notifyPaused') as HTMLInputElement).checked = config.notify.onPaused;
  (input('draftMaxLength') as HTMLInputElement).value = String(config.ai.draftMaxLength);
  // 每日上限与相关性阈值
  (input('likeLimit') as HTMLInputElement).value = String(config.actions.like.dailyLimit);
  (input('favoriteLimit') as HTMLInputElement).value = String(config.actions.favorite.dailyLimit);
  (input('followLimit') as HTMLInputElement).value = String(config.actions.follow.dailyLimit);
  (input('commentLimit') as HTMLInputElement).value = String(config.actions.comment.dailyLimit);
  (input('thresholdLike') as HTMLInputElement).value = String(config.thresholds.like);
  (input('thresholdFavorite') as HTMLInputElement).value = String(config.thresholds.favorite);
  (input('thresholdFollow') as HTMLInputElement).value = String(config.thresholds.follow);
  (input('thresholdDraftComment') as HTMLInputElement).value = String(config.thresholds.draftComment);
  // 线索挖掘
  (input('leadEnabled') as HTMLInputElement).checked = config.leadMining.enabled;
  (input('leadMaxTargets') as HTMLInputElement).value = String(config.leadMining.maxTargetsPerRun);
  (input('leadMaxComments') as HTMLInputElement).value = String(config.leadMining.maxCommentsScan);
  (input('leadTargetScore') as HTMLInputElement).value = String(config.leadMining.targetScore);
  (input('leadMaybeScore') as HTMLInputElement).value = String(config.leadMining.maybeScore);
  (input('leadLikeCount') as HTMLInputElement).value = String(config.leadMining.likePostsPerTarget);
  (input('leadProfilePosts') as HTMLInputElement).value = String(config.leadMining.profilePostsToAnalyze);
  (input('leadFollow') as HTMLInputElement).checked = config.leadMining.followTargets;
  (input('leadLike') as HTMLInputElement).checked = config.leadMining.likeTargets;
  (input('leadSaveRejected') as HTMLInputElement).checked = config.leadMining.saveRejected;
  input('leadExclude').value = config.leadMining.excludeKeywords.join('，');
  (input('leadMinAge') as HTMLInputElement).value = String(config.leadMining.minAge);
  configLoaded = true;
}

async function refreshDrafts(): Promise<void> {
  const { drafts } = await send<{ drafts: Array<Record<string, unknown>> }>({ type: 'LIST_DRAFTS' });
  // 折叠时也能看到草稿数量
  $('draftsCount').textContent = drafts.length ? `· ${drafts.length} 条` : '';
  if (!drafts.length) {
    $('drafts').innerHTML = '<div class="muted">暂无草稿</div>';
    return;
  }
  $('drafts').innerHTML = drafts.map((d) => `
    <div class="draft">
      <div class="muted">${escapeHtml(String(d.postTitle ?? '').slice(0, 40))}</div>
      <div class="text">${escapeHtml(String(d.draft ?? ''))}</div>
      <div class="row">
        <button data-id="${d.id}" data-status="used">已用</button>
        <button data-id="${d.id}" data-status="discarded">弃用</button>
      </div>
    </div>`).join('');
  $('drafts').querySelectorAll<HTMLButtonElement>('button[data-id]').forEach((btn) => {
    btn.onclick = async () => {
      await send({ type: 'MARK_DRAFT', id: Number(btn.dataset.id), status: btn.dataset.status as 'used' | 'discarded' });
      await refreshDrafts();
    };
  });
}

$('run').onclick = async () => {
  const result = await send<{ ok: boolean; reason?: string }>({ type: 'START_RUN' });
  if (!result.ok && result.reason) {
    $('reason').style.display = 'block';
    $('reason').textContent = `无法启动：${result.reason}`;
    return;
  }
  await refresh();
};
$('pause').onclick = async () => { await send({ type: 'PAUSE_RUN' }); await refresh(); };
$('resume').onclick = async () => { await send({ type: 'RESUME_RUN' }); await refresh(); };
$('stop').onclick = async () => { await send({ type: 'STOP_RUN' }); await refresh(); };

const CONFIG_INPUT_IDS = ['stage', 'maxCards', 'actionPauseMs', 'skipOnFailure', 'topics', 'exclude', 'apiKey', 'model', 'enableLike', 'enableFavorite', 'enableFollow', 'autoComment', 'enableVision', 'draftMaxLength',
  'reportEndpoint', 'reportToken', 'reportAccountId', 'reportAccountLabel', 'reportAccountSelect',
  'notifyWebhook', 'notifyFinished', 'notifyPaused',
  'likeLimit', 'favoriteLimit', 'followLimit', 'commentLimit',
  'thresholdLike', 'thresholdFavorite', 'thresholdFollow', 'thresholdDraftComment',
  'leadEnabled', 'leadMaxTargets', 'leadMaxComments', 'leadTargetScore', 'leadMaybeScore', 'leadLikeCount',
  'leadProfilePosts', 'leadFollow', 'leadLike', 'leadSaveRejected', 'leadExclude', 'leadMinAge'];

let saving = false;
let pendingSave = false;

async function saveConfig(): Promise<void> {
  if (saving) { pendingSave = true; return; }
  saving = true;
  try {
    // 空主题时回退到默认，避免 ConfigSchema 校验失败导致保存无效
    const topics = input('topics').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
    const finalTopics = topics.length ? topics : [...EXT_DEFAULT_TOPICS];
    if (!topics.length) input('topics').value = finalTopics.join('，');

    const patch = {
      task: {
        stage: Number(input('stage').value),
        maxCardsPerSession: Number((input('maxCards') as HTMLInputElement).value) || 100,
        actionPauseMs: Math.max(500, Number((input('actionPauseMs') as HTMLInputElement).value) || 3000),
        skipOnFailure: (input('skipOnFailure') as HTMLInputElement).checked,
        interestTopics: finalTopics,
        excludeKeywords: input('exclude').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      },
      ai: { model: input('model').value.trim() || 'deepseek-v4-flash', apiKey: input('apiKey').value.trim(), autoComment: (input('autoComment') as HTMLInputElement).checked, enableVision: (input('enableVision') as HTMLInputElement).checked, draftMaxLength: clampLength(input('draftMaxLength').value, 20) },
      reporting: {
        // 地址与 token 已内置（隐藏字段随配置保存），用户只需选择账号
        endpoint: input('reportEndpoint').value.trim(),
        token: input('reportToken').value.trim(),
        accountId: ((input('reportAccountSelect') as HTMLSelectElement).value || input('reportAccountId').value.trim() || 'acc-01'),
        accountLabel: (() => {
          const select = input('reportAccountSelect') as HTMLSelectElement;
          const opt = select.selectedOptions[0];
          // 下拉项文案为「名称（id）」，取名称部分；没有选项时用输入框
          return opt && opt.value ? opt.textContent?.replace(/（[^（）]*）\s*$/, '').trim() || '' : input('reportAccountLabel').value.trim();
        })(),
      },
      notify: {
        webhookUrl: input('notifyWebhook').value.trim(),
        onFinished: (input('notifyFinished') as HTMLInputElement).checked,
        onPaused: (input('notifyPaused') as HTMLInputElement).checked,
      },
      thresholds: {
        like: clamp01(input('thresholdLike').value, 0.5),
        favorite: clamp01(input('thresholdFavorite').value, 0.7),
        follow: clamp01(input('thresholdFollow').value, 0.5),
        draftComment: clamp01(input('thresholdDraftComment').value, 0.5),
      },
      actions: {
        like: { enabled: (input('enableLike') as HTMLInputElement).checked, dailyLimit: clampLimit(input('likeLimit').value, 30) },
        favorite: { enabled: (input('enableFavorite') as HTMLInputElement).checked, dailyLimit: clampLimit(input('favoriteLimit').value, 15) },
        follow: { enabled: (input('enableFollow') as HTMLInputElement).checked, dailyLimit: clampLimit(input('followLimit').value, 10) },
        comment: { dailyLimit: clampLimit(input('commentLimit').value, 10) },
      },
      leadMining: {
        enabled: (input('leadEnabled') as HTMLInputElement).checked,
        maxTargetsPerRun: clampLimit(input('leadMaxTargets').value, 10) || 10,
        maxCommentsScan: clampLimit(input('leadMaxComments').value, 200) || 200,
        targetScore: Math.min(100, clampLimit(input('leadTargetScore').value, 70)),
        maybeScore: Math.min(100, clampLimit(input('leadMaybeScore').value, 40)),
        likePostsPerTarget: Math.min(10, clampLimit(input('leadLikeCount').value, 2)),
        profilePostsToAnalyze: clampLimit(input('leadProfilePosts').value, 6) || 6,
        followTargets: (input('leadFollow') as HTMLInputElement).checked,
        likeTargets: (input('leadLike') as HTMLInputElement).checked,
        saveRejected: (input('leadSaveRejected') as HTMLInputElement).checked,
        minAge: clampLimit(input('leadMinAge').value, 20),
        excludeKeywords: input('leadExclude').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      },
    };
    const result = await send<{ ok: boolean; config?: AppConfig }>({ type: 'SET_CONFIG', config: patch });
    if (result.ok) {
      $('saveHint').className = 'muted ok';
      $('saveHint').textContent = `✓ 已自动保存 · ${new Date().toLocaleTimeString()}`;
      if (result.config) {
        input('topics').value = result.config.task.interestTopics.join('，');
        input('exclude').value = result.config.task.excludeKeywords.join('，');
        input('model').value = result.config.ai.model;
        (input('maxCards') as HTMLInputElement).value = String(result.config.task.maxCardsPerSession);
        (input('actionPauseMs') as HTMLInputElement).value = String(result.config.task.actionPauseMs);
        (input('autoComment') as HTMLInputElement).checked = result.config.ai.autoComment;
        (input('enableVision') as HTMLInputElement).checked = result.config.ai.enableVision;
        (input('draftMaxLength') as HTMLInputElement).value = String(result.config.ai.draftMaxLength);
        (input('enableLike') as HTMLInputElement).checked = result.config.actions.like.enabled;
        (input('enableFavorite') as HTMLInputElement).checked = result.config.actions.favorite.enabled;
        (input('enableFollow') as HTMLInputElement).checked = result.config.actions.follow.enabled;
        (input('likeLimit') as HTMLInputElement).value = String(result.config.actions.like.dailyLimit);
        (input('favoriteLimit') as HTMLInputElement).value = String(result.config.actions.favorite.dailyLimit);
        (input('followLimit') as HTMLInputElement).value = String(result.config.actions.follow.dailyLimit);
        (input('commentLimit') as HTMLInputElement).value = String(result.config.actions.comment.dailyLimit);
        (input('thresholdLike') as HTMLInputElement).value = String(result.config.thresholds.like);
        (input('thresholdFavorite') as HTMLInputElement).value = String(result.config.thresholds.favorite);
        (input('thresholdFollow') as HTMLInputElement).value = String(result.config.thresholds.follow);
        (input('thresholdDraftComment') as HTMLInputElement).value = String(result.config.thresholds.draftComment);
        input('reportEndpoint').value = result.config.reporting.endpoint;
        input('reportToken').value = result.config.reporting.token;
        input('reportAccountId').value = result.config.reporting.accountId;
        input('reportAccountLabel').value = result.config.reporting.accountLabel;
        (input('reportAccountSelect') as HTMLSelectElement).value = result.config.reporting.accountId;
        input('notifyWebhook').value = result.config.notify.webhookUrl;
        (input('notifyFinished') as HTMLInputElement).checked = result.config.notify.onFinished;
        (input('notifyPaused') as HTMLInputElement).checked = result.config.notify.onPaused;
      }
    } else {
      $('saveHint').className = 'muted err';
      $('saveHint').textContent = '✗ 自动保存失败，请稍后重试';
    }
  } catch (err) {
    $('saveHint').className = 'muted err';
    $('saveHint').textContent = `✗ 自动保存失败：${(err as Error).message}`;
  } finally {
    saving = false;
    if (pendingSave) {
      pendingSave = false;
      void saveConfig();
    }
  }
}

for (const id of CONFIG_INPUT_IDS) {
  $(id).addEventListener('change', () => { void saveConfig(); });
}

async function refreshLead(): Promise<void> {
  const status = await send<{ state: string; reason?: string; summary: Record<string, number>; events?: AppEvent[]; tabActive: boolean }>({ type: 'LEAD_GET_STATUS' });
  const running = status.state === 'running' || status.state === 'paused';
  ($('leadRun') as HTMLButtonElement).disabled = running;
  ($('leadPause') as HTMLButtonElement).disabled = status.state !== 'running';
  ($('leadResume') as HTMLButtonElement).disabled = status.state !== 'paused';
  ($('leadStop') as HTMLButtonElement).disabled = !running;
  const reason = $('leadReason');
  if (status.state === 'paused' && status.reason) {
    reason.style.display = 'block';
    reason.textContent = `暂停原因：${status.reason}`;
  } else reason.style.display = 'none';
  $('leadHint').textContent = status.tabActive ? '✓ 检测到小红书标签页，请保持可见' : '⚠ 未检测到小红书标签页';
  const s = status.summary;
  $('leadStats').innerHTML = [
    ['评论', s.commentsScanned], ['主页', s.profilesOpened], ['目标', s.targets], ['观察', s.maybe],
    ['淘汰', s.rejected], ['关注', s.followed], ['点赞', s.liked],
  ].map(([k, v]) => `<div>${k}<b>${v ?? 0}</b></div>`).join('');

  const { leads } = await send<{ leads: Array<Record<string, unknown>> }>({ type: 'LEAD_LIST' });
  $('leadCount').textContent = leads.length ? `· ${leads.length} 条` : '';
  $('leadList').innerHTML = leads.length
    ? leads.slice(0, 50).map((l) => {
        const decision = String(l.decision ?? '');
        const label = decision === 'target' ? '目标' : decision === 'maybe' ? '观察' : '淘汰';
        const followed = l.followed ? ' · 已关注' : '';
        const liked = Number(l.likedCount ?? 0) > 0 ? ` · 赞${l.likedCount}` : '';
        return `<div class="draft"><div class="muted">${escapeHtml(label)} · ${escapeHtml(String(l.nickname ?? ''))} · ${l.score ?? 0} 分${followed}${liked}</div>
          <div class="text">${escapeHtml((Array.isArray(l.reasons) ? l.reasons : []).join('；').slice(0, 120))}</div></div>`;
      }).join('')
    : '<div class="muted">暂无线索</div>';
}

$('leadRun').onclick = async () => {
  const result = await send<{ ok: boolean; reason?: string }>({ type: 'LEAD_START' });
  if (!result.ok && result.reason) {
    $('leadReason').style.display = 'block';
    $('leadReason').textContent = `无法启动：${result.reason}`;
    return;
  }
  await refreshLead();
};
$('leadPause').onclick = async () => { await send({ type: 'LEAD_PAUSE' }); await refreshLead(); };
$('leadResume').onclick = async () => { await send({ type: 'LEAD_RESUME' }); await refreshLead(); };
$('leadStop').onclick = async () => { await send({ type: 'LEAD_STOP' }); await refreshLead(); };

$('notifyTest').onclick = async () => {
  const hint = $('notifyHint');
  hint.className = 'muted';
  hint.textContent = '发送中…';
  const result = await send<{ ok: boolean; error?: string; skipped?: string }>({ type: 'NOTIFY_TEST' });
  if (result.ok) {
    hint.className = 'muted ok';
    hint.textContent = '✓ 已发送，请查看企业微信群';
  } else {
    hint.className = 'muted err';
    hint.textContent = `✗ ${result.skipped ?? result.error ?? '发送失败'}`;
  }
};

void refreshLead();
setInterval(() => { void refreshLead(); }, 3000);

$('exportAudit').onclick = async () => {
  const { json } = await send<{ json: string }>({ type: 'EXPORT_AUDIT' });
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `xhs-audit-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
};

// 日志滚动控制
$('events').addEventListener('scroll', () => {
  const ev = $('events');
  const atBottom = ev.scrollTop + ev.clientHeight >= ev.scrollHeight - 24;
  userScrolledUp = !atBottom;
});

$('autoScroll').onchange = () => {
  if ((input('autoScroll') as HTMLInputElement).checked) {
    userScrolledUp = false;
    const ev = $('events');
    ev.scrollTop = ev.scrollHeight;
  }
  $('followHint').textContent = (input('autoScroll') as HTMLInputElement).checked ? '· 跟随中' : '· 已固定';
};

$('scrollBottom').onclick = () => {
  userScrolledUp = false;
  (input('autoScroll') as HTMLInputElement).checked = true;
  const ev = $('events');
  ev.scrollTop = ev.scrollHeight;
  $('followHint').textContent = '· 跟随中';
};

$('copyLogs').onclick = async () => {
  const text = Array.from($('events').children).map((el) => (el as HTMLElement).textContent ?? '').join('\n');
  await navigator.clipboard.writeText(text);
  const btn = $('copyLogs');
  btn.textContent = '已复制 ✓';
  setTimeout(() => { btn.textContent = '复制日志'; }, 1500);
};

// 设置抽屉：齿轮打开，遮罩/关闭按钮/Esc 关闭
const overlay = $('settingsOverlay') as HTMLDivElement;
const openSettings = $('openSettings') as HTMLButtonElement;
const closeSettings = $('closeSettings') as HTMLButtonElement;

function setSettingsOpen(open: boolean): void {
  overlay.hidden = !open;
  if (open) closeSettings.focus();
  else openSettings.focus();
}

openSettings.onclick = () => setSettingsOpen(true);
closeSettings.onclick = () => setSettingsOpen(false);
overlay.addEventListener('click', (e) => { if (e.target === overlay) setSettingsOpen(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !overlay.hidden) setSettingsOpen(false);
});

void refresh();
setInterval(() => { void refresh(); }, 2500);
