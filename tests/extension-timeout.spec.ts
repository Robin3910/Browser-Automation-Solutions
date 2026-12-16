import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'extension/src/background/index.ts'), 'utf8');

test.describe('content script 消息超时', () => {
  test('动作执行类消息放宽到 60s，快速探测保持 8s', () => {
    expect(source).toContain('const FAST_TIMEOUT_MS = 8000');
    expect(source).toContain('const SLOW_TIMEOUT_MS = 60_000');

    const slowList = source.slice(source.indexOf('const SLOW_MSG_TYPES'), source.indexOf('function timeoutFor'));
    for (const type of ['EXECUTE_BATCH', 'EXECUTE_ACTION', 'EXECUTE_FOLLOW', 'SELECT_FOLDER', 'PUBLISH_COMMENT']) {
      expect(slowList).toContain(type);
    }
    expect(slowList).not.toContain('DETECT_STATE');
    expect(slowList).not.toContain('COLLECT_CARDS');

    // sendC 必须使用按消息类型计算的超时，而不是写死 8000
    const sendC = source.slice(source.indexOf('async function sendC'), source.indexOf('function buildAI'));
    expect(sendC).toContain('timeoutFor(msg)');
    expect(sendC).not.toMatch(/withTimeout\(send[^)]*,\s*8000/);
  });
});
