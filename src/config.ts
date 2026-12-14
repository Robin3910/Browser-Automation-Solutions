/**
 * Playwright 版配置入口：复用纯 schema（src/config-schema.ts），
 * 并增加 Node 专属的 loadConfig（读取本地 config.json）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { ConfigSchema, type AppConfig } from './config-schema';

export { ConfigSchema, DEFAULT_CONFIG, configTemplate, type AppConfig } from './config-schema';

export function loadConfig(filePath = 'config.json'): AppConfig {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `未找到配置文件 ${path.resolve(filePath)}，请先运行 "npm run dev -- init" 生成模板`,
    );
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown;
  const parsed = ConfigSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `配置文件校验失败:\n${parsed.error.issues
        .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
        .join('\n')}`,
    );
  }
  return parsed.data;
}
