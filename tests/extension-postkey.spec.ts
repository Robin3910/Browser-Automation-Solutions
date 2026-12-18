import { test, expect } from '@playwright/test';
import { noteIdFromHref, postKeyOf, postTextHash } from '../extension/src/shared/utils-browser';
import { noteIdFromHref as nodeNoteId, postKeyOf as nodePostKey } from '../src/utils';

/** 帖子唯一 ID 与同步协议的纯逻辑测试（不依赖浏览器） */

test('noteId 从 /explore/<id> 与 /discovery/item/<id> 解析', () => {
  expect(noteIdFromHref('https://www.xiaohongshu.com/explore/65a1b2c3d4e5f6a7b8c9d0e1')).toBe('65a1b2c3d4e5f6a7b8c9d0e1');
  expect(noteIdFromHref('/discovery/item/abcDEF123?xsec=1')).toBe('abcDEF123');
  expect(noteIdFromHref(null)).toBeNull();
  expect(noteIdFromHref('https://www.xiaohongshu.com/user/profile/u1')).toBeNull();
});

test('postKey 优先平台帖子 ID，取不到时退回内容哈希', () => {
  const card = { title: '黄金行情', excerpt: '摘要', authorName: '老王' };
  const hash = postTextHash(card);
  expect(postKeyOf({ noteHref: 'https://www.xiaohongshu.com/explore/abc123' }, hash)).toBe('xhs:abc123');
  expect(postKeyOf({ noteHref: null, noteId: 'direct-id' }, hash)).toBe('xhs:direct-id');
  expect(postKeyOf({ noteHref: 'https://www.xiaohongshu.com/user/profile/u1' }, hash)).toBe(`hash:${hash}`);
});

test('同一帖子标题变化后 postKey 保持不变（note id 稳定）', () => {
  const href = 'https://www.xiaohongshu.com/explore/stable123';
  const a = postKeyOf({ noteHref: href }, postTextHash({ title: '旧标题', excerpt: '', authorName: 'A' }));
  const b = postKeyOf({ noteHref: href }, postTextHash({ title: '改过的标题', excerpt: '', authorName: 'A' }));
  expect(a).toBe(b);
});

test('扩展版与 Node 版 postKey 逻辑一致', () => {
  const samples = [
    { href: 'https://www.xiaohongshu.com/explore/xyz789', hash: 'h1' },
    { href: null, hash: 'h2' },
    { href: 'https://www.xiaohongshu.com/discovery/item/q1w2e3', hash: 'h3' },
  ];
  for (const s of samples) {
    expect(noteIdFromHref(s.href)).toBe(nodeNoteId(s.href));
    expect(postKeyOf({ noteHref: s.href }, s.hash)).toBe(nodePostKey({ noteHref: s.href }, s.hash));
  }
});
