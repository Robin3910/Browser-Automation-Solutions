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
  'reportEndpoint', 'reportToken', 'reportAccountId', 'reportAccountLabel',
  'likeLimit', 'favoriteLimit', 'followLimit', 'commentLimit',
  'thresholdLike', 'thresholdFavorite', 'thresholdFollow', 'thresholdDraftComment'];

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
        endpoint: input('reportEndpoint').value.trim(),
        token: input('reportToken').value.trim(),
        accountId: input('reportAccountId').value.trim() || 'acc-01',
        accountLabel: input('reportAccountLabel').value.trim(),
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
