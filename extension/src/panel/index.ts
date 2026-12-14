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

async function refresh(): Promise<void> {
  const status = await send<{ state: string; reason?: string; stage: number; summary: Record<string, number>; events: AppEvent[]; tabActive: boolean }>({ type: 'GET_STATUS' });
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
    ['确认', s.actionsConfirmed], ['未知', s.actionsUnknown], ['失败', s.actionsFailed], ['草稿', s.draftsCreated],
    ['评论', s.commentsPublished],
  ];
  $('stats').innerHTML = fields.map(([k, v]) => `<div>${k}<b>${v ?? 0}</b></div>`).join('');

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
  (input('enableLike') as HTMLInputElement).checked = config.actions.like.enabled;
  (input('enableFavorite') as HTMLInputElement).checked = config.actions.favorite.enabled;
  (input('enableFollow') as HTMLInputElement).checked = config.actions.follow.enabled;
  (input('autoComment') as HTMLInputElement).checked = config.ai.autoComment;
  (input('enableVision') as HTMLInputElement).checked = config.ai.enableVision;
  input('topics').value = config.task.interestTopics.join('，');
  input('exclude').value = config.task.excludeKeywords.join('，');
  input('model').value = config.ai.model;
  input('apiKey').value = config.ai.apiKey ?? '';
  configLoaded = true;
}

async function refreshDrafts(): Promise<void> {
  const { drafts } = await send<{ drafts: Array<Record<string, unknown>> }>({ type: 'LIST_DRAFTS' });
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

const CONFIG_INPUT_IDS = ['stage', 'maxCards', 'actionPauseMs', 'topics', 'exclude', 'apiKey', 'model', 'enableLike', 'enableFavorite', 'enableFollow', 'autoComment', 'enableVision'];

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
        interestTopics: finalTopics,
        excludeKeywords: input('exclude').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      },
      ai: { model: input('model').value.trim() || 'deepseek-v4-flash', apiKey: input('apiKey').value.trim(), autoComment: (input('autoComment') as HTMLInputElement).checked, enableVision: (input('enableVision') as HTMLInputElement).checked },
      actions: {
        like: { enabled: (input('enableLike') as HTMLInputElement).checked },
        favorite: { enabled: (input('enableFavorite') as HTMLInputElement).checked },
        follow: { enabled: (input('enableFollow') as HTMLInputElement).checked },
      },
    };
    const result = await send<{ ok: boolean; config?: AppConfig }>({ type: 'SET_CONFIG', config: patch });
    if (result.ok) {
      $('saveHint').textContent = `✓ 已自动保存 · ${new Date().toLocaleTimeString()}`;
      if (result.config) {
        input('topics').value = result.config.task.interestTopics.join('，');
        input('exclude').value = result.config.task.excludeKeywords.join('，');
        input('model').value = result.config.ai.model;
        (input('maxCards') as HTMLInputElement).value = String(result.config.task.maxCardsPerSession);
        (input('actionPauseMs') as HTMLInputElement).value = String(result.config.task.actionPauseMs);
        (input('autoComment') as HTMLInputElement).checked = result.config.ai.autoComment;
        (input('enableVision') as HTMLInputElement).checked = result.config.ai.enableVision;
        (input('enableLike') as HTMLInputElement).checked = result.config.actions.like.enabled;
        (input('enableFavorite') as HTMLInputElement).checked = result.config.actions.favorite.enabled;
        (input('enableFollow') as HTMLInputElement).checked = result.config.actions.follow.enabled;
      }
    } else {
      $('saveHint').textContent = '✗ 自动保存失败，请稍后重试';
    }
  } catch (err) {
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

void refresh();
setInterval(() => { void refresh(); }, 2500);
