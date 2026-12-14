import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AppEvent, EventLevel, FeedCard } from './types';

/**
 * 帖子去重哈希：标题 + 摘要 + 作者，归一化空白与标点后 sha256。
 * 同一帖子在信息流中重复出现（重渲染/回到顶部）时哈希保持一致。
 */
export function postTextHash(card: Pick<FeedCard, 'title' | 'excerpt' | 'authorName'>): string {
  const normalized = [card.title, card.excerpt, card.authorName]
    .join('\n')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function truncate(text: string, max = 80): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

/** 带中止信号的 sleep：暂停/停止时能立即打断冷却等待 */
export function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new Error('aborted'));
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('aborted'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/** JSONL 运行日志 + 控制台输出 + 事件总线回调 */
export class RunLogger {
  private readonly stream: fs.WriteStream;

  constructor(
    logDir: string,
    private readonly onEvent?: (event: AppEvent) => void,
  ) {
    fs.mkdirSync(logDir, { recursive: true });
    const file = path.join(logDir, `run-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
    this.stream = fs.createWriteStream(file, { flags: 'a' });
  }

  log(level: EventLevel, type: string, message: string, data?: Record<string, unknown>): void {
    const event: AppEvent = { at: nowIso(), level, type, message, data };
    this.stream.write(`${JSON.stringify(event)}\n`);
    const prefix = { info: '  ', warn: '⚠ ', error: '✗ ', action: '→ ' }[level];
    console.log(`${prefix}${message}`);
    this.onEvent?.(event);
  }

  info(type: string, message: string, data?: Record<string, unknown>): void {
    this.log('info', type, message, data);
  }

  warn(type: string, message: string, data?: Record<string, unknown>): void {
    this.log('warn', type, message, data);
  }

  error(type: string, message: string, data?: Record<string, unknown>): void {
    this.log('error', type, message, data);
  }

  action(type: string, message: string, data?: Record<string, unknown>): void {
    this.log('action', type, message, data);
  }

  close(): void {
    this.stream.end();
  }
}
