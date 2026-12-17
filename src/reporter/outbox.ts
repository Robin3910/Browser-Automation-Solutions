/**
 * 本地 outbox：上报失败的运行结果先落盘，等网络恢复后补报。
 * 一个 runId 只保留最新一份 payload（重复入队会覆盖）。
 */
import fs from 'node:fs';
import path from 'node:path';

export interface OutboxItem {
  id: string;
  payload: unknown;
  attempts: number;
  nextAttemptAt: string;
  lastError?: string;
  createdAt: string;
}

const BACKOFF_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];

export class Outbox {
  private items: OutboxItem[];

  constructor(private readonly filePath: string) {
    this.items = this.load();
  }

  private load(): OutboxItem[] {
    try {
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as OutboxItem[];
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.items, null, 2), 'utf8');
  }

  enqueue(item: { id: string; payload: unknown }): void {
    this.items = this.items.filter((existing) => existing.id !== item.id);
    this.items.push({
      id: item.id,
      payload: item.payload,
      attempts: 0,
      nextAttemptAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    this.save();
  }

  pending(now = Date.now()): OutboxItem[] {
    return this.items.filter((item) => Date.parse(item.nextAttemptAt) <= now);
  }

  all(): OutboxItem[] {
    return [...this.items];
  }

  update(id: string, patch: Partial<OutboxItem>): void {
    this.items = this.items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    this.save();
  }

  /** 记录一次失败：指数退避，下一次什么时候再试。 */
  markAttempt(id: string, error: string): void {
    const item = this.items.find((i) => i.id === id);
    if (!item) return;
    const attempts = item.attempts + 1;
    const delay = BACKOFF_MS[Math.min(attempts - 1, BACKOFF_MS.length - 1)] ?? BACKOFF_MS[BACKOFF_MS.length - 1]!;
    this.update(id, {
      attempts,
      lastError: error,
      nextAttemptAt: new Date(Date.now() + delay).toISOString(),
    });
  }

  remove(id: string): void {
    this.items = this.items.filter((item) => item.id !== id);
    this.save();
  }
}
