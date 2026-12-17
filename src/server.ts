import http from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AppConfig } from './config';
import type { AuditStore } from './db';
import type { AppEvent, RunState } from './types';
import { Orchestrator } from './orchestrator';
import { RuntimeController } from './runtime';
import { RunLogger } from './utils';
import { createReporter } from './reporter';
import path from 'node:path';

type StateEvent = { type: 'state'; state: RunState; reason?: string };

/**
 * 本地 Web 控制台（方案 4：CLI + 简单 Web UI，本地端口）。
 * - GET  /               控制台页面
 * - GET  /api/status     运行状态、事件流、最近动作
 * - POST /api/run        启动任务
 * - POST /api/pause|resume|stop
 * - GET  /api/drafts     评论草稿列表
 * - POST /api/drafts/:id 标记草稿 used/discarded
 */
export function startServer(config: AppConfig, store: AuditStore): Promise<http.Server> {
  const runtime = new RuntimeController();
  const events: (AppEvent | StateEvent)[] = [];
  const keepEvents = (event: AppEvent | StateEvent) => {
    events.push(event);
    if (events.length > 300) events.splice(0, events.length - 300);
  };
  runtime.onEvent(keepEvents);

  let logger: RunLogger | null = null;
  let running = false;
  let lastSummary: unknown = null;
  const reporter = createReporter(config);

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const send = (status: number, body: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(body));
    };

    try {
      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(CONSOLE_HTML);
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/status') {
        send(200, {
          state: runtime.currentState,
          reason: runtime.reason,
          running,
          stage: config.task.stage,
          lastSummary,
          events: events.slice(-120),
          recentActions: store.recentActions(20),
          recentRuns: store.recentRuns(5),
        });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/run') {
        if (running) {
          send(409, { error: '任务已在运行' });
          return;
        }
        running = true;
        logger?.close();
        logger = new RunLogger(path.resolve(config.dirs.artifactsDir, 'logs'), keepEvents);
        // 上次失败的运行先补报，再启动新任务
        void reporter?.flush().catch(() => undefined);
        const orchestrator = new Orchestrator({
          config,
          store,
          runtime,
          logger,
          reporter,
          account: { accountId: config.reporting.accountId, label: config.reporting.accountLabel || null },
        });
        orchestrator
          .run()
          .then((summary) => {
            lastSummary = summary;
          })
          .catch((err: Error) => {
            keepEvents({ at: new Date().toISOString(), level: 'error', type: 'run', message: err.message });
          })
          .finally(() => {
            running = false;
            logger?.close();
          });
        send(202, { ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/pause') {
        void runtime.pause('用户从控制台暂停');
        send(200, { ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/resume') {
        runtime.resume();
        send(200, { ok: true });
        return;
      }

      if (req.method === 'POST' && url.pathname === '/api/stop') {
        runtime.stop();
        send(200, { ok: true });
        return;
      }

      if (req.method === 'GET' && url.pathname === '/api/drafts') {
        send(200, { drafts: store.listDrafts() });
        return;
      }

      const draftMatch = url.pathname.match(/^\/api\/drafts\/(\d+)$/);
      if (req.method === 'POST' && draftMatch?.[1]) {
        const body = await readBody(req);
        const status = body.status === 'discarded' ? 'discarded' : 'used';
        store.setDraftStatus(Number(draftMatch[1]), status);
        send(200, { ok: true });
        return;
      }

      send(404, { error: 'not found' });
    } catch (err) {
      send(500, { error: (err as Error).message });
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.server.port, '127.0.0.1', () => {
      const address = server.address() as AddressInfo;
      console.log(`\n  控制台已启动: http://127.0.0.1:${address.port}\n`);
      resolve(server);
    });
  });
}

function readBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const CONSOLE_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>小红书 AI 互动助手 · 控制台</title>
<style>
  :root { --bg:#f6f7f9; --card:#fff; --line:#e5e7eb; --text:#1f2329; --muted:#6b7280;
          --red:#ff2442; --green:#16a34a; --amber:#d97706; --blue:#2563eb; }
  * { box-sizing: border-box; }
  body { margin:0; font-family:-apple-system,"Segoe UI","Microsoft YaHei",sans-serif; background:var(--bg); color:var(--text); }
  header { background:#fff; border-bottom:1px solid var(--line); padding:14px 20px; display:flex; align-items:center; gap:14px; }
  header h1 { font-size:16px; margin:0; }
  .badge { font-size:12px; padding:2px 10px; border-radius:999px; color:#fff; background:var(--muted); }
  .badge.running { background:var(--green); } .badge.paused { background:var(--amber); }
  .badge.error { background:var(--red); } .badge.stopped { background:#64748b; } .badge.idle { background:var(--blue); }
  main { display:grid; grid-template-columns: 360px 1fr; gap:16px; padding:16px 20px; max-width:1280px; margin:0 auto; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:10px; padding:14px 16px; }
  .card h2 { font-size:14px; margin:0 0 10px; }
  button { border:1px solid var(--line); background:#fff; border-radius:8px; padding:7px 14px; font-size:13px; cursor:pointer; }
  button:hover { border-color:#cbd5e1; }
  button.primary { background:var(--red); color:#fff; border-color:var(--red); }
  button:disabled { opacity:.45; cursor:not-allowed; }
  .row { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
  .stat { display:grid; grid-template-columns: repeat(2, 1fr); gap:8px; }
  .stat div { background:var(--bg); border-radius:8px; padding:8px 10px; font-size:12px; color:var(--muted); }
  .stat b { display:block; font-size:18px; color:var(--text); }
  #events { height:420px; overflow-y:auto; font-size:12px; font-family:Consolas,monospace; }
  #events div { padding:3px 0; border-bottom:1px dashed #f1f5f9; white-space:pre-wrap; word-break:break-all; }
  .lv-warn { color:var(--amber); } .lv-error { color:var(--red); } .lv-action { color:var(--green); }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th, td { text-align:left; padding:6px 4px; border-bottom:1px solid #f1f5f9; }
  td.draft { max-width:380px; white-space:pre-wrap; }
  .muted { color:var(--muted); font-size:12px; }
  .reason { background:#fffbeb; border:1px solid #fde68a; color:#92400e; border-radius:8px; padding:8px 10px; font-size:12px; margin-top:8px; display:none; }
</style>
</head>
<body>
<header>
  <h1>小红书 AI 互动助手 · 控制台</h1>
  <span id="state" class="badge idle">idle</span>
  <span id="stage" class="muted"></span>
</header>
<main>
  <div>
    <div class="card" style="margin-bottom:16px;">
      <h2>任务控制</h2>
      <div class="row">
        <button id="btnRun" class="primary">启动任务</button>
        <button id="btnPause" disabled>暂停</button>
        <button id="btnResume" disabled>恢复</button>
        <button id="btnStop" disabled>停止</button>
      </div>
      <div id="reason" class="reason"></div>
      <div class="muted">停止后不会自动恢复已排队动作；验证码/登录失效会进入暂停等待人工处理。</div>
    </div>
    <div class="card" style="margin-bottom:16px;">
      <h2>本次运行</h2>
      <div class="stat" id="stats"></div>
    </div>
    <div class="card">
      <h2>最近动作记录</h2>
      <table id="actions"><thead><tr><th>时间</th><th>动作</th><th>结果</th></tr></thead><tbody></tbody></table>
    </div>
  </div>
  <div>
    <div class="card" style="margin-bottom:16px;">
      <h2>实时日志</h2>
      <div id="events"></div>
    </div>
    <div class="card">
      <h2>评论草稿（审核后手动复制发布）</h2>
      <table id="drafts"><thead><tr><th>帖子</th><th>草稿</th><th></th></tr></thead><tbody></tbody></table>
      <div class="muted" id="draftsEmpty">暂无草稿。阶段 2 起由 AI 生成。</div>
    </div>
  </div>
</main>
<script>
const $ = (id) => document.getElementById(id);
let timer = null;

async function api(path, method = 'GET', body) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

async function refresh() {
  const s = await api('/api/status');
  const badge = $('state');
  badge.textContent = s.state;
  badge.className = 'badge ' + s.state;
  $('stage').textContent = '阶段 ' + s.stage;
  const running = s.running;
  $('btnRun').disabled = running || s.state === 'running';
  $('btnPause').disabled = !running || s.state !== 'running';
  $('btnResume').disabled = s.state !== 'paused';
  $('btnStop').disabled = !running && s.state !== 'paused';
  const reasonBox = $('reason');
  if (s.state === 'paused' && s.reason) { reasonBox.style.display = 'block'; reasonBox.textContent = '暂停原因：' + s.reason; }
  else reasonBox.style.display = 'none';

  const sum = s.lastSummary || {};
  const fields = [
    ['扫描卡片', sum.cardsScanned], ['去重跳过', sum.cardsSkippedDuplicate],
    ['规则排除', sum.cardsSkippedExcluded], ['AI 判定', sum.decisionsMade],
    ['动作确认', sum.actionsConfirmed], ['结果未知', sum.actionsUnknown],
    ['动作失败', sum.actionsFailed], ['评论草稿', sum.draftsCreated],
  ];
  $('stats').innerHTML = fields.map(([k, v]) => '<div>' + k + '<b>' + (v ?? 0) + '</b></div>').join('');

  const ev = $('events');
  ev.innerHTML = s.events.map((e) => {
    if (e.type === 'state') return '<div class="muted">[状态] ' + e.state + (e.reason ? ' · ' + e.reason : '') + '</div>';
    const time = (e.at || '').slice(11, 19);
    return '<div class="lv-' + e.level + '">' + time + ' ' + escapeHtml(e.message) + '</div>';
  }).join('');
  ev.scrollTop = ev.scrollHeight;

  $('actions').querySelector('tbody').innerHTML = (s.recentActions || []).map((a) =>
    '<tr><td>' + (a.created_at || '').slice(11, 19) + '</td><td>' + a.action + '</td><td>' + a.outcome + '</td></tr>'
  ).join('');
}

async function refreshDrafts() {
  const { drafts } = await api('/api/drafts');
  const tbody = $('drafts').querySelector('tbody');
  $('draftsEmpty').style.display = drafts.length ? 'none' : 'block';
  tbody.innerHTML = drafts.map((d) =>
    '<tr><td>' + escapeHtml((d.post_title || '').slice(0, 30)) + '</td><td class="draft">' + escapeHtml(d.draft) +
    '</td><td><button onclick="markDraft(' + d.id + ',\\'used\\')">已用</button> <button onclick="markDraft(' + d.id + ',\\'discarded\\')">弃用</button></td></tr>'
  ).join('');
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

window.markDraft = async (id, status) => { await api('/api/drafts/' + id, 'POST', { status }); refreshDrafts(); };

$('btnRun').onclick = async () => { await api('/api/run', 'POST'); refresh(); };
$('btnPause').onclick = async () => { await api('/api/pause', 'POST'); refresh(); };
$('btnResume').onclick = async () => { await api('/api/resume', 'POST'); refresh(); };
$('btnStop').onclick = async () => { await api('/api/stop', 'POST'); refresh(); };

async function tick() { try { await refresh(); } catch {} try { await refreshDrafts(); } catch {} }
tick();
timer = setInterval(tick, 2000);
</script>
</body>
</html>`;
