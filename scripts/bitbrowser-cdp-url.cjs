#!/usr/bin/env node
/**
 * 获取比特浏览器窗口的 CDP HTTP 地址。
 * 优先用 Local API /browser/ports；未打开时用 /browser/open 启动指定窗口。
 */
const http = require('http');

const LOCAL_API = process.env.BITBROWSER_API || 'http://127.0.0.1:54345';
const PROFILE_ID = process.env.BITBROWSER_PROFILE_ID || '';

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body ?? {});
    const req = http.request(`${LOCAL_API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
      timeout: 60_000,
    }, (res) => {
      let out = '';
      res.on('data', (c) => (out += c));
      res.on('end', () => {
        try { resolve(JSON.parse(out)); } catch (e) { reject(new Error(`Invalid JSON from ${path}: ${out.slice(0, 200)}`)); }
      });
    });
    req.on('timeout', () => req.destroy(new Error(`Timeout calling ${path}`)));
    req.on('error', reject);
    req.end(data);
  });
}

async function main() {
  const ports = await post('/browser/ports');
  if (!ports.success) throw new Error(ports.msg || 'Failed to get BitBrowser ports');
  const entries = Object.entries(ports.data || {});
  let port = PROFILE_ID ? entries.find(([id]) => id === PROFILE_ID)?.[1] : entries[0]?.[1];
  let openedId = PROFILE_ID || (entries[0]?.[0] ?? '');

  if (!port && PROFILE_ID) {
    const opened = await post('/browser/open', { id: PROFILE_ID, queue: true });
    if (!opened.success) throw new Error(opened.msg || 'Failed to open BitBrowser profile');
    port = String(opened.data?.http || '').replace(/^https?:\/\//, '').split(':').at(-1);
    if (!port) throw new Error('Open succeeded but no debug port returned');
  }
  if (!port) throw new Error('No open BitBrowser profile. Set BITBROWSER_PROFILE_ID or open a window manually.');
  const cdpUrl = `http://127.0.0.1:${port}`;
  process.stdout.write(`${cdpUrl}\n`);
  if (process.env.BITBROWSER_DEBUG) console.error(`profile=${openedId} cdp=${cdpUrl}`);
}

main().catch((err) => { console.error(err.message); process.exitCode = 1; });
