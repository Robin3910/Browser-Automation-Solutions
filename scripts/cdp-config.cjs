const http = require('http');
const PORT = 59051;
const EXT_ID = 'oepmeebkdiilkndapchedfnohpekbife';
function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (res) => {
      let b = ''; res.on('data', (c) => (b += c));
      res.on('end', () => { try { resolve(JSON.parse(b)); } catch (e) { reject(e); } });
    }).on('error', reject);
  });
}
async function connect(filter) {
  const t = (await getJson('/json/list')).find(filter);
  if (!t) throw new Error('target not found');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  let id = 0; const p = new Map();
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data.toString()); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id); } });
  return { ws, send: (method, params = {}) => new Promise((r) => { const i = ++id; p.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }) };
}
async function ev(conn, expression) {
  const r = await conn.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value ?? { exception: r.result?.exceptionDetails?.text };
}
(async () => {
  const conn = await connect((t) => t.type === 'service_worker' && t.url.includes(EXT_ID));
  const data = await ev(conn, `(async () => {
    const cfg = (await chrome.storage.local.get('config')).config;
    const st = (await chrome.storage.session.get('runtimeState')).runtimeState;
    return {
      config: cfg ? {
        stage: cfg.task?.stage,
        interests: cfg.task?.interestTopics,
        autoComment: cfg.ai?.autoComment,
        enableVision: cfg.ai?.enableVision,
        model: cfg.ai?.model,
        hasApiKey: !!cfg.ai?.apiKey,
        apiKeyPrefix: cfg.ai?.apiKey?.slice(0, 8),
        thresholds: cfg.thresholds,
        actions: cfg.actions,
        maxCards: cfg.task?.maxCardsPerSession,
      } : null,
      state: st?.state, reason: st?.reason, summary: st?.summary,
      events: (st?.events ?? []).map(e => e.at.slice(11,19) + ' ' + e.level + ' ' + e.type + ': ' + e.message),
    };
  })()`);
  console.log(JSON.stringify(data, null, 2));
  conn.ws.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
