const http = require('http');
const PORT = 59051;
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
  return r.result?.result?.value ?? { exception: r.result?.exceptionDetails?.text, error: r.error };
}
(async () => {
  const which = process.argv[2] ?? 'panel';
  if (which === 'panel') {
    const conn = await connect((t) => t.url.includes('/panel.html'));
    console.log(JSON.stringify(await evaluate(conn, `({
      url: location.href,
      stateText: document.querySelector('#state')?.textContent ?? null,
      reasonText: document.querySelector('#reason')?.textContent ?? null,
      logLines: Array.from(document.querySelectorAll('#events > *')).slice(-30).map(e => e.textContent),
      summary: document.querySelector('#summary')?.textContent?.slice(0, 500) ?? null,
      config: (function(){ const t = document.querySelector('#config')?.textContent ?? ''; return t.slice(0,300); })(),
    })`), null, 2));
    conn.ws.close();
  } else if (which === 'keys') {
    const conn = await connect((t) => t.type === 'service_worker' && t.url.includes('oepmeebkdiilkndapchedfnohpekbife'));
    console.log(JSON.stringify(await evaluate(conn, `(async () => ({
      session: await chrome.storage.session.get(null),
      localKeys: Object.keys(await chrome.storage.local.get(null)),
    }))()`), null, 2));
    conn.ws.close();
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
