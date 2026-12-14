/**
 * 通过 CDP 连接比特浏览器窗口，读取扩展日志与状态。
 * 用法: node scripts/cdp-debug.cjs [command]
 *   status  - 打印 storage.session 状态与最近事件
 *   eval    - 在 Service Worker 执行表达式（见 EXPRESSIONS）
 *   page    - 在小红书页面执行诊断表达式
 */
const http = require('http');

const PORT = 59051;
const EXT_ID = 'oepmeebkdiilkndapchedfnohpekbife';

function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (res) => {
      let body = '';
      res.on('data', (c) => (body += c));
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}

async function connect(targetFilter) {
  const targets = await getJson('/json/list');
  const t = targets.find(targetFilter);
  if (!t) throw new Error('target not found');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data.toString());
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  return { ws, send, target: t };
}

async function evaluate(conn, expression) {
  const r = await conn.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.error) throw new Error(JSON.stringify(r.error));
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text + ' ' + JSON.stringify(r.result.exceptionDetails.exception?.description ?? ''));
  return r.result?.result?.value;
}

(async () => {
  const cmd = process.argv[2] ?? 'status';
  if (cmd === 'status') {
    const conn = await connect((t) => t.type === 'service_worker' && t.url.includes(EXT_ID));
    const data = await evaluate(conn, `(async () => {
      const s = await chrome.storage.session.get('runtimeState');
      const st = s.runtimeState;
      if (!st) return { error: 'no state in storage.session' };
      return {
        state: st.state, reason: st.reason, stage: st.stage,
        summary: st.summary, completedRounds: st.completedRounds,
        activeAction: st.activeAction, pendingActions: st.pendingActions?.length,
        queue: st.queue?.length, cardsScanned: st.summary?.cardsScanned,
        lastEvents: (st.events ?? []).slice(-40),
      };
    })()`);
    console.log(JSON.stringify(data, null, 2));
    conn.ws.close();
  } else if (cmd === 'page') {
    const conn = await connect((t) => t.type === 'page' && t.url.includes('xiaohongshu.com/explore'));
    const data = await evaluate(conn, `({
      url: location.href,
      state: (function(){
        const bar = document.querySelector('.interact-container .buttons.engage-bar-style');
        const close = document.querySelector('.close-circle');
        const cards = document.querySelectorAll('section.note-item').length;
        return { detailBar: !!bar, closeBtn: !!close, cards };
      })(),
      like: (function(){
        const b = document.querySelector('.interact-container .buttons .left .like-wrapper');
        return b ? { cls: b.className, text: b.textContent.trim().slice(0,20) } : null;
      })(),
      favorite: (function(){
        const b = document.querySelector('.interact-container .buttons .left .collect-wrapper');
        return b ? { cls: b.className, text: b.textContent.trim().slice(0,20) } : null;
      })(),
      follow: (function(){
        const b = document.querySelector('.note-detail-follow-btn button.follow-button');
        return b ? { cls: b.className, text: b.textContent.trim().slice(0,20) } : null;
      })(),
    })`);
    console.log(JSON.stringify(data, null, 2));
    conn.ws.close();
  }
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
