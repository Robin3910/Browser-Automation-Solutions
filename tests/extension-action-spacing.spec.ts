import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'extension/src/content/dom.ts'), 'utf8');

test.describe('Like/favorite 随机间隔', () => {
  test('executeBatch 在 like 与 favorite 之间等待随机 1-2 秒', () => {
    const fn = source.slice(source.indexOf('export async function executeBatch'), source.indexOf('/** content script 消息入口'));
    expect(fn).toContain('1000 + Math.random() * 1000');
    expect(fn).toContain("a.action === 'like'");
    expect(fn).toMatch(/setTimeout[\s\S]*random/);
  });
});
