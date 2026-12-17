/**
 * 线索本地存储（IndexedDB，独立库）：
 * - leads：按 key（accountId:platformUserId）去重的主记录
 * - lead_actions：关注/点赞的互动流水
 * 与互动任务的审计库分离，互不影响。
 */
import type { LeadRecord } from '../../../src/lead/types';

const DB_NAME = 'xhs-lead-mining';
const DB_VERSION = 1;
const STORES = ['leads', 'lead_actions'] as const;
type StoreName = (typeof STORES)[number];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('leads')) {
        db.createObjectStore('leads', { keyPath: 'key' }).createIndex('decision', 'decision');
      }
      if (!db.objectStoreNames.contains('lead_actions')) {
        db.createObjectStore('lead_actions', { keyPath: 'id', autoIncrement: true }).createIndex('leadKey', 'leadKey');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then((db) => new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = fn(transaction.objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  }));
}

export interface LeadActionRow {
  leadKey: string;
  runId: string;
  action: 'follow' | 'like';
  outcome: string;
  targetHash: string;
  createdAt: string;
}

export class LeadStore {
  async get(key: string): Promise<LeadRecord | null> {
    const row = await tx<LeadRecord | undefined>('leads', 'readonly', (s) => s.get(key));
    return row ?? null;
  }

  /** 已存在则合并（保留首次创建时间与已完成的互动标记） */
  async upsert(record: LeadRecord): Promise<LeadRecord> {
    const existing = await this.get(record.key);
    const merged: LeadRecord = existing
      ? {
          ...record,
          createdAt: existing.createdAt,
          followed: existing.followed || record.followed,
          likedCount: Math.max(existing.likedCount, record.likedCount),
          status: existing.followed ? existing.status : record.status,
        }
      : record;
    await tx('leads', 'readwrite', (s) => s.put(merged));
    return merged;
  }

  async addAction(row: LeadActionRow): Promise<void> {
    await tx('lead_actions', 'readwrite', (s) => s.put(row));
  }

  async list(limit = 500): Promise<LeadRecord[]> {
    const all = await tx<LeadRecord[]>('leads', 'readonly', (s) => s.getAll());
    return all.reverse().slice(0, limit);
  }

  async actionsByRun(runId: string): Promise<LeadActionRow[]> {
    const all = await tx<LeadActionRow[]>('lead_actions', 'readonly', (s) => s.getAll());
    return all.filter((r) => r.runId === runId);
  }

  /** 当天某动作的成功次数（关注/点赞的日上限用） */
  async countToday(action: 'follow' | 'like'): Promise<number> {
    const all = await tx<LeadActionRow[]>('lead_actions', 'readonly', (s) => s.getAll());
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return all.filter((r) =>
      r.action === action &&
      ['confirmed', 'already'].includes(r.outcome) &&
      Date.parse(r.createdAt) >= today.getTime(),
    ).length;
  }

  /** 当天某动作最近一次时间戳（冷却用） */
  async lastAt(action: 'follow' | 'like'): Promise<number | null> {
    const all = await tx<LeadActionRow[]>('lead_actions', 'readonly', (s) => s.getAll());
    const times = all.filter((r) => r.action === action && r.outcome === 'confirmed')
      .map((r) => Date.parse(r.createdAt));
    return times.length ? Math.max(...times) : null;
  }

  async exportJson(): Promise<string> {
    const [leads, actions] = await Promise.all([
      tx<LeadRecord[]>('leads', 'readonly', (s) => s.getAll()),
      tx<LeadActionRow[]>('lead_actions', 'readonly', (s) => s.getAll()),
    ]);
    return JSON.stringify({ leads, actions }, null, 2);
  }
}
