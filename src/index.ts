import fs from 'node:fs';
import path from 'node:path';
import { configTemplate, loadConfig } from './config';
import { AuditStore } from './db';
import { Orchestrator } from './orchestrator';
import { RuntimeController, isStateEvent } from './runtime';
import { RunLogger } from './utils';
import { startServer } from './server';
import { launchLoginSession } from './browser/login';
import { createReporter } from './reporter';

const HELP = `
小红书 AI 互动助手（浏览器版）

用法: npm run dev -- <命令> [选项]

命令:
  init            生成 config.json 配置模板
  login           以持久化 profile 启动浏览器，手动完成一次小红书登录
  run             以 CLI 方式运行一次任务（无 Web UI）
  serve           启动本地 Web 控制台（推荐）

选项:
  --config <file> 配置文件路径（默认 config.json）
  --stage <n>     覆盖任务阶段 1|2|3
`;

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0] ?? 'serve';
  const getFlag = (name: string): string | undefined => {
    const idx = argv.indexOf(name);
    return idx >= 0 ? argv[idx + 1] : undefined;
  };

  if (command === '-h' || command === '--help' || command === 'help') {
    console.log(HELP);
    return;
  }

  const configPath = getFlag('--config') ?? 'config.json';

  if (command === 'init') {
    if (fs.existsSync(configPath)) {
      console.log(`配置文件已存在: ${path.resolve(configPath)}（未覆盖）`);
      return;
    }
    fs.writeFileSync(configPath, configTemplate(), 'utf8');
    console.log(`已生成配置模板: ${path.resolve(configPath)}`);
    console.log('请按需修改兴趣主题、动作开关、配额与阈值后再运行。');
    return;
  }

  const config = loadConfig(configPath);
  const stageOverride = getFlag('--stage');
  if (stageOverride) {
    const stage = Number(stageOverride);
    if (stage !== 1 && stage !== 2 && stage !== 3) throw new Error('--stage 只接受 1|2|3');
    config.task.stage = stage;
  }

  if (command === 'login') {
    await launchLoginSession(config);
    return;
  }

  const store = new AuditStore(config.dirs.dataDir);

  if (command === 'serve') {
    const server = await startServer(config, store);
    console.log('按 Ctrl+C 退出。浏览器 profile 与数据库均在本机，请勿提交到版本库。');
    const shutdown = () => {
      server.close();
      store.close();
      process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    return;
  }

  if (command === 'run') {
    const runtime = new RuntimeController();
    const logger = new RunLogger(path.resolve(config.dirs.artifactsDir, 'logs'));
    runtime.onEvent((event) => {
      if (isStateEvent(event)) {
        console.log(`[状态] ${event.state}${event.reason ? ` · ${event.reason}` : ''}`);
      }
    });
    const reporter = createReporter(config);
    // 上次失败的运行先补报
    if (reporter) await reporter.flush().catch(() => undefined);
    const orchestrator = new Orchestrator({
      config,
      store,
      runtime,
      logger,
      reporter,
      account: { accountId: config.reporting.accountId, label: config.reporting.accountLabel || null },
    });
    const summary = await orchestrator.run();
    logger.close();
    store.close();
    console.log('\n运行摘要:', JSON.stringify(summary, null, 2));
    return;
  }

  console.log(`未知命令: ${command}`);
  console.log(HELP);
  process.exitCode = 1;
}

main().catch((err: Error) => {
  console.error(`错误: ${err.message}`);
  process.exitCode = 1;
});
