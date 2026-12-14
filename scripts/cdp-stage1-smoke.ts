import { loadConfig } from '../src/config';
import { AuditStore } from '../src/db';
import { RuntimeController, isStateEvent } from '../src/runtime';
import { RunLogger } from '../src/utils';
import { Orchestrator } from '../src/orchestrator';

async function getCdpUrl(): Promise<string> {
  if (process.env.CDP_URL) return process.env.CDP_URL;
  const api = process.env.BITBROWSER_API || 'http://127.0.0.1:54345';
  const profileId = process.env.BITBROWSER_PROFILE_ID;
  if (!profileId) throw new Error('Set CDP_URL or BITBROWSER_PROFILE_ID');
  const res = await fetch(`${api}/browser/ports`, { method: 'POST' });
  const json = await res.json() as { success?: boolean; data?: Record<string, string> };
  if (!json.success || !json.data?.[profileId]) throw new Error(`No CDP port for profile ${profileId}`);
  return `http://127.0.0.1:${json.data[profileId]}`;
}

async function main() {
  const config = loadConfig('config.bitbrowser-cdp.json');
  config.browser.mode = 'cdp';
  config.browser.cdpUrl = await getCdpUrl();
  config.task.stage = 1;
  config.task.maxCardsPerSession = 5;
  config.task.maxEmptyScrolls = 1;
  config.ai.dailyCallLimit = 0;

  const runtime = new RuntimeController();
  runtime.onEvent((event) => {
    if (isStateEvent(event)) console.log(`[状态] ${event.state}${event.reason ? ` · ${event.reason}` : ''}`);
  });
  const logger = new RunLogger('artifacts/cdp-stage1-logs');
  const store = new AuditStore(config.dirs.dataDir);
  const orchestrator = new Orchestrator({ config, store, runtime, logger });
  const summary = await orchestrator.run();
  logger.close();
  store.close();
  console.log('\n运行摘要:', JSON.stringify(summary, null, 2));
}

main().catch((err) => { console.error('ERROR', err.message); process.exitCode = 1; });
