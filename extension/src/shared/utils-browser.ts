/**
 * src/utils.ts 的浏览器兼容版本。
 * 只复用与 Node 版一致的纯逻辑（哈希/truncate/时间），去掉 fs/path 依赖。
 * 哈希算法与 Node 版 postTextHash 完全一致（归一化后 SHA-256 十六进制）。
 */

export function postTextHash(card: { title: string; excerpt: string; authorName: string }): string {
  // 同步 sha256：使用轻量纯 JS 实现，与 Web Crypto 的异步接口无关，供策略引擎同步调用
  const normalized = [card.title, card.excerpt, card.authorName]
    .join('\n')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return sha256Hex(normalized);
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** 从帖子链接中提取平台唯一 ID（/explore/<id> 或 /discovery/item/<id>） */
export function noteIdFromHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const match = href.match(/\/(?:explore|discovery\/item)\/([0-9a-zA-Z]+)/);
  return match?.[1] ?? null;
}

/**
 * 帖子全局唯一键：优先平台帖子 ID，取不到时退回内容哈希。
 * 与 Node 版 src/utils.ts 逻辑一致。
 */
export function postKeyOf(
  card: { noteHref?: string | null; noteId?: string | null },
  textHash: string,
): string {
  const noteId = card.noteId ?? noteIdFromHref(card.noteHref);
  return noteId ? `xhs:${noteId}` : `hash:${textHash}`;
}

export function truncate(text: string, max = 80): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

/** 纯 JS SHA-256（同步），输出与 node:crypto createHash('sha256').digest('hex') 一致 */
function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  let H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const withOne = bytes.length + 1;
  const paddedLen = Math.ceil((withOne + 8) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(paddedLen - 4, bitLen >>> 0);

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) w[i] = view.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i += 1) {
      const s0 = ror(w[i - 15]!, 7) ^ ror(w[i - 15]!, 18) ^ (w[i - 15]! >>> 3);
      const s1 = ror(w[i - 2]!, 17) ^ ror(w[i - 2]!, 19) ^ (w[i - 2]! >>> 10);
      w[i] = (w[i - 16]! + s0 + w[i - 7]! + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ror(e!, 6) ^ ror(e!, 11) ^ ror(e!, 25);
      const ch = (e! & f!) ^ (~e! & g!);
      const t1 = (h! + S1 + ch + K[i]! + w[i]!) >>> 0;
      const S0 = ror(a!, 2) ^ ror(a!, 13) ^ ror(a!, 22);
      const maj = (a! & b!) ^ (a! & c!) ^ (b! & c!);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d! + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H = new Uint32Array([H[0]! + a!, H[1]! + b!, H[2]! + c!, H[3]! + d!, H[4]! + e!, H[5]! + f!, H[6]! + g!, H[7]! + h!]);
  }
  return Array.from(H, (n) => n.toString(16).padStart(8, '0')).join('');
}

function ror(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}
