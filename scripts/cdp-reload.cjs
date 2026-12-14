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
  return { ws, target: t, send: (method, params = {}) => new Promise((resolve) => {
    const mid = ++id; pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  }) };
}
async function evaluate(conn, expression) {
  const r = await conn.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value ?? { exception: r.result?.exceptionDetails?.text, error: r.error };
}
(async () => {
  const conn = await connect((t) => t.url.includes('chrome://extensions'));
  // chrome://extensions 页面用 Shadow DOM，递归查找扩展卡片里的"重新加载"按钮
  const result = await evaluate(conn, `(function(){
    function deepQuery(root, selector) {
      const found = root.querySelector(selector);
      if (found) return found;
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) { const r = deepQuery(el.shadowRoot, selector); if (r) return r; }
      }
      return null;
    }
    const cards = [];
    function walk(root, depth) {
      for (const el of root.querySelectorAll('*')) {
        if (el.tagName === 'EXTENSIONS-ITEM') cards.push(el);
        if (el.shadowRoot && depth < 8) walk(el.shadowRoot, depth + 1);
      }
    }
    walk(document, 0);
    const target = cards.find(c => JSON.stringify(c).includes('${EXT_ID}') || (c.shadowRoot?.textContent||'').includes('AI'));
    return { cardCount: cards.length, targetFound: !!target,
      targetText: target?.shadowRoot?.textContent?.slice(0,300) ?? null,
      reloadBtn: target ? !!deepQuery(target.shadowRoot, '#reloadButton, [title*="重载"], [title*="Reload"], cr-icon-button[icon="refresh"]') : false };
  })()`);
  console.log(JSON.stringify(result, null, 2));
  conn.ws.close();
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
