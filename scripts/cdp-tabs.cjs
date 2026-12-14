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
(async () => {
  const ts = await getJson('/json/list');
  for (const t of ts.filter(x => x.type === 'page' && x.url.includes('xiaohongshu.com'))) {
    console.log(JSON.stringify({ id: t.id, title: t.title, url: t.url }));
  }
})().catch(e => { console.error('ERROR', e.message); process.exit(1); });
