import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');

test.describe('follow 阈值默认为 0.5', () => {
  test('schema 默认值与模板均为 0.5', () => {
    const schema = fs.readFileSync(path.join(root, 'src/config-schema.ts'), 'utf8');
    expect(schema).toMatch(/follow: z\.number\(\)\.min\(0\)\.max\(1\)\.default\(0\.5\)/);
    expect(schema).toMatch(/thresholds: \{[^}]*follow: 0\.5/);
  });

  test('已保存的旧配置 0.85 会自动迁移到 0.5', () => {
    const storage = fs.readFileSync(path.join(root, 'extension/src/shared/storage.ts'), 'utf8');
    expect(storage).toContain('config.thresholds.follow === 0.85');
    expect(storage).toContain('config.thresholds.follow = 0.5');
  });
});
