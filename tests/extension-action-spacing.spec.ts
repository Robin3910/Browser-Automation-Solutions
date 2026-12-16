import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'extension/src/content/dom.ts'), 'utf8');

test.describe('动作随机间隔', () => {
  test('executeBatch 每个动作之间等待随机 2-4 秒', () => {
    const fn = source.slice(source.indexOf('export async function executeBatch'), source.indexOf('/** content script 消息入口'));
    expect(fn).toContain('2000 + Math.random() * 2000');
    expect(fn).toMatch(/if \(i > 0\) await jitter\(\)/);
    expect(fn).toMatch(/setTimeout[\s\S]*random/);
  });
});
