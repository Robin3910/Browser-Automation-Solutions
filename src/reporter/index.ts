/**
 * 由配置创建 Reporter（含 outbox）。未配置 endpoint 时返回 null，不上报。
 */
import path from 'node:path';
import type { AppConfig } from '../config';
import { Outbox } from './outbox';
import { Reporter } from './reporter';

export function createReporter(config: AppConfig): Reporter | null {
  const { reporting, dirs } = config;
  if (!reporting.endpoint) return null;
  const token = reporting.token || process.env[reporting.tokenEnv] || '';
  if (!token) return null;
  return new Reporter({
    endpoint: reporting.endpoint,
    token,
    accountId: reporting.accountId,
    accountLabel: reporting.accountLabel || null,
    deviceName: reporting.deviceName || null,
    timeoutMs: reporting.timeoutMs,
    outbox: new Outbox(path.resolve(dirs.dataDir, reporting.outboxFile)),
  });
}
