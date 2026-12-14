import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'extension/src/background/index.ts'), 'utf8');

test.describe('收藏夹选择应为可选步骤', () => {
  test('SELECT_FOLDER 失败时不暂停任务', () => {
    const block = source.slice(source.indexOf('async function executeBatchInDetail'), source.indexOf('/** 在作者主页时优先处理待关注任务 */'));
    expect(block).toContain("type: 'SELECT_FOLDER'");
    expect(block).not.toContain("state.reason = '收藏弹窗结构不匹配，请人工处理'");
  });

  test('收藏弹窗不可见时不阻断批次', () => {
    const dom = fs.readFileSync(path.join(root, 'extension/src/content/dom.ts'), 'utf8');
    const fn = dom.slice(dom.indexOf('export function selectFavoriteFolder'), dom.indexOf('/**\n * 自动发布评论'));
    // 保持接口语义：false 代表没有可选项，由调用方按可选处理
    expect(fn).toContain('if (!dialog) return false;');
  });

  test('批量动作不再做 like/favorite 动作级冷却', () => {
    const block = source.slice(source.indexOf('async function executeBatchInDetail'), source.indexOf('/** 在作者主页时优先处理待关注任务 */'));
    expect(block).not.toContain('cooldownRemaining');
    expect(block).not.toContain('冷却中');
  });

  test('卡片间隔使用可配置的 actionPauseMs', () => {
    expect(source).toContain('cfg.task.actionPauseMs');
  });
});
