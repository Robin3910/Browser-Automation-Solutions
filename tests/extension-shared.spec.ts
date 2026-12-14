import { test, expect } from '@playwright/test';
import { ConfigSchema, configTemplate } from '../src/config-schema';
import { postTextHash as nodeHash } from '../src/utils';
import { postTextHash as browserHash } from '../extension/src/shared/utils-browser';
import { DEFAULT_CONFIG } from '../src/config-schema';

test.describe('扩展版与 Playwright 版共享协议', () => {
  test('配置 schema 由两版共用，DeepSeek 参数正常解析', () => {
    const raw = JSON.parse(configTemplate());
    raw.ai = {
      ...raw.ai,
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-v4-flash',
      apiKey: 'sk-test',
      extraBody: { thinking: { type: 'disabled' } },
    };
    raw.task.stage = 2;
    const config = ConfigSchema.parse(raw);
    expect(config.task.stage).toBe(2);
    expect(config.ai.extraBody).toEqual({ thinking: { type: 'disabled' } });
    expect(config.ai.model).toBe('deepseek-v4-flash');
  });

  test('浏览器版哈希与 Node 版完全一致（跨端去重合用）', () => {
    const samples = [
      { title: 'AI 工具实测', excerpt: '摘要 内容', authorName: '效率博主' },
      { title: '读书笔记\n知识管理', excerpt: ' 带空格 ', authorName: '作者A' },
      { title: '', excerpt: '只有摘要', authorName: '' },
    ];
    for (const card of samples) {
      expect(browserHash(card)).toBe(nodeHash(card));
    }
  });

  test('默认配置与模板解析结果一致', () => {
    const template = ConfigSchema.parse(JSON.parse(configTemplate()));
    expect(template.task.stage).toBe(DEFAULT_CONFIG.task.stage);
    expect(template.actions.like.dailyLimit).toBe(DEFAULT_CONFIG.actions.like.dailyLimit);
    expect(template.ai.enableScreenshot).toBe(false);
  });
});
