const http = require('http');
const PORT = 59051;
const EXT_ID = 'oepmeebkdiilkndapchedfnohpekbife';
function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (res) => {
      let body = ''; res.on('data', (c) => (body += c));
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}
async function connect(filter) {
  const t = (await getJson('/json/list')).find(filter);
  if (!t) throw new Error('target not found');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  let id = 0; const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data.toString());
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  return { ws, send: (method, params = {}) => new Promise((resolve) => {
    const mid = ++id; pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  }) };
}
async function evaluate(conn, expression) {
  const r = await conn.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value ?? { exception: r.result?.exceptionDetails?.text };
}
(async () => {
  const conn = await connect((t) => t.type === 'service_worker' && t.url.includes(EXT_ID));
  const src = await evaluate(conn, `(async () => {
    const r = await fetch(chrome.runtime.getURL('background.js') + '?t=' + Date.now());
    return await r.text();
  })()`);
  const content = await evaluate(conn, `(async () => {
    const r = await fetch(chrome.runtime.getURL('content.js') + '?t=' + Date.now());
    return await r.text();
  })()`);
  console.log(JSON.stringify({
    background: {
      bytes: src.length,
      hasTitleArg: src.includes('title: state.activeAction.title'),
      hasOpenFailure: src.includes('openResult.ok'),
    },
    content: {
      bytes: content.length,
      hasDetailModal: content.includes('waitForDetailModal'),
      hasDataNoteId: content.includes('data-note-id'),
      hasCloseCircle: content.includes('.close-circle'),
    },
  }, null, 2));
  conn.ws.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
