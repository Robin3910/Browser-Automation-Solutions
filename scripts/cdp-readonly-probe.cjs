const http = require('http');

const PORT = 59051;
const expression = `(function () {
  const visible = (el) => { const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0; };
  const cards = [...document.querySelectorAll('section.note-item')];
  const titles = cards.slice(0, 5).map((c) => (c.querySelector('.title')?.innerText || c.innerText).trim().split('\\n')[0]);
  return JSON.stringify({
    url: location.href,
    title: document.title,
    readyState: document.readyState,
    loginModalVisible: [...document.querySelectorAll('.login-container,.login-modal,.login-box')].some(visible),
    loginHint: document.body.innerText.includes('登录后推荐更懂你的笔记'),
    phoneHint: document.body.innerText.includes('输入手机号'),
    cardCount: cards.length,
    sampleTitles: titles,
    bodyLength: document.body.innerText.length,
  });
})()`;

http.get({ host: '127.0.0.1', port: PORT, path: '/json/list' }, (res) => {
  let body = '';
  res.on('data', (chunk) => (body += chunk));
  res.on('end', () => {
    const target = JSON.parse(body).find((t) => t.type === 'page' && t.url.includes('xiaohongshu.com'));
    if (!target) throw new Error('No XHS page target');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.addEventListener('open', () => {
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
    });
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data.toString());
      if (msg.id === 1) {
        console.log(msg.result?.result?.value || JSON.stringify(msg.result || msg));
        ws.close();
      }
    });
    ws.addEventListener('error', (event) => { console.error('WebSocket error', event.message); process.exitCode = 1; });
  });
}).on('error', (err) => { console.error(err.message); process.exitCode = 1; });
