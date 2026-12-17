/**
 * IndexedDB 审计库（扩展版）。
 * 表结构与 Node 版 db.ts 保持一致，接口兼容 PolicyEngine 所需的最小面。
 */
import type { AIDecision, ActionOutcome, ActionType } from '../../../src/types';
import type { AuditPort } from './audit-port';

const DB_NAME = 'xhs-ai-companion';
const DB_VERSION = 1;
const STORES = ['posts', 'decisions', 'actions', 'runs', 'drafts'] as const;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('posts')) db.createObjectStore('posts', { keyPath: 'textHash' });
      if (!db.objectStoreNames.contains('decisions')) db.createObjectStore('decisions', { keyPath: 'id', autoIncrement: true }).createIndex('hash', 'textHash');
      if (!db.objectStoreNames.contains('actions')) db.createObjectStore('actions', { keyPath: 'id', autoIncrement: true }).createIndex('hash', 'textHash');
      if (!db.objectStoreNames.contains('runs')) db.createObjectStore('runs', { keyPath: 'runId' });
      if (!db.objectStoreNames.contains('drafts')) db.createObjectStore('drafts', { keyPath: 'id', autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(store: (typeof STORES)[number], mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then((db) => new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = fn(transaction.objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  }));
}

function txAll<T>(store: (typeof STORES)[number], fn: (s: IDBObjectStore) => IDBRequest<T[]>): Promise<T[]> {
  return tx(store, 'readonly', fn);
}

export class IDBAuditStore implements AuditPort {
  countActionsToday(action: ActionType): number {
    // 同步方法供 PolicyEngine 使用：用缓存计数（由 background 刷新）
    return this.todayCounts[action] ?? 0;
  }

  lastActionAt(action: ActionType): number | null {
    return this.lastActionCache[action] ?? null;
  }

  /** 在每次 run 前从 IndexedDB 刷新计数缓存，保证策略引擎同步接口可用 */
  async refreshCounters(): Promise<void> {
    const all = await txAll<Record<string, unknown>>('actions', (s) => s.getAll());
    const today = new Date(); today.setHours(0, 0, 0, 0);
    for (const action of ['like', 'favorite', 'follow'] as ActionType[]) {
      this.todayCounts[action] = all.filter((r) =>
        r.action === action &&
        ['confirmed', 'already'].includes(String(r.outcome)) &&
        Date.parse(String(r.createdAt)) >= today.getTime(),
      ).length;
      const confirmed = all.filter((r) => r.action === action && r.outcome === 'confirmed');
      const times = confirmed.map((r) => Date.parse(String(r.createdAt)));
      this.lastActionCache[action] = times.length ? Math.max(...times) : null;
    }
    this.commentCount = all.filter((r) =>
      r.action === 'comment' &&
      ['confirmed', 'already'].includes(String(r.outcome)) &&
      Date.parse(String(r.createdAt)) >= today.getTime(),
    ).length;
  }

  private todayCounts: Partial<Record<ActionType, number>> = {};
  private lastActionCache: Partial<Record<ActionType, number | null>> = {};
  private commentCount = 0;

  async registerPost(card: { title: string; excerpt: string; authorName: string }, textHash: string): Promise<boolean> {
    const existing = await tx<unknown | undefined>('posts', 'readonly', (s) => s.get(textHash));
    if (existing) return false;
    await tx('posts', 'readwrite', (s) => s.put({
      textHash,
      title: card.title,
      authorName: card.authorName,
      status: 'seen',
      createdAt: new Date().toISOString(),
    }));
    return true;
  }

  async updatePostStatus(textHash: string, status: string): Promise<void> {
    const post = await tx<Record<string, unknown> | undefined>('posts', 'readonly', (s) => s.get(textHash));
    if (post) await tx('posts', 'readwrite', (s) => s.put({ ...post, status }));
  }

  async saveDecision(runId: string, textHash: string, model: string, promptVersion: string, decision: AIDecision): Promise<void> {
    await tx('decisions', 'readwrite', (s) => s.put({
      runId, textHash, model, promptVersion, ...decision, createdAt: new Date().toISOString(),
    }));
  }

  async saveAction(runId: string, textHash: string, action: ActionType, outcome: ActionOutcome, stateBefore: string | null, stateAfter: string | null, failureReason?: string): Promise<void> {
    await tx('actions', 'readwrite', (s) => s.put({
      runId, textHash, action, outcome, stateBefore, stateAfter,
      failureReason: failureReason ?? null, createdAt: new Date().toISOString(),
    }));
    // 立即更新内存缓存，让连续动作策略生效
    if (outcome === 'confirmed' || outcome === 'already') {
      this.todayCounts[action] = (this.todayCounts[action] ?? 0) + 1;
      if (outcome === 'confirmed') this.lastActionCache[action] = Date.now();
    }
  }

  countCommentsToday(): number {
    return this.commentCount;
  }

  async saveComment(runId: string, textHash: string, outcome: ActionOutcome): Promise<void> {
    await tx('actions', 'readwrite', (s) => s.put({
      runId, textHash, action: 'comment', outcome, stateBefore: null, stateAfter: null,
      failureReason: null, createdAt: new Date().toISOString(),
    }));
    if (outcome === 'confirmed' || outcome === 'already') this.commentCount += 1;
  }

  async saveDraft(runId: string, textHash: string, postTitle: string, noteHref: string | null, draft: string): Promise<void> {
    await tx('drafts', 'readwrite', (s) => s.put({
      runId, textHash, postTitle, noteHref, draft, status: 'pending', createdAt: new Date().toISOString(),
    }));
  }

  async listDrafts(status = 'pending'): Promise<Array<Record<string, unknown>>> {
    const all = await txAll<Record<string, unknown>>('drafts', (s) => s.getAll());
    return all.filter((d) => d.status === status).reverse();
  }

  async setDraftStatus(id: number, status: 'used' | 'discarded'): Promise<void> {
    const draft = await tx<Record<string, unknown> | undefined>('drafts', 'readonly', (s) => s.get(id));
    if (draft) await tx('drafts', 'readwrite', (s) => s.put({ ...draft, status }));
  }

  async recentActions(limit = 50): Promise<Array<Record<string, unknown>>> {
    const all = await txAll<Record<string, unknown>>('actions', (s) => s.getAll());
    return all.reverse().slice(0, limit);
  }

  /** 某次运行的动作明细（上报管理后台用） */
  async listActionsByRun(runId: string, limit = 5000): Promise<Array<Record<string, unknown>>> {
    const all = await txAll<Record<string, unknown>>('actions', (s) => s.getAll());
    const rows = all.filter((r) => r.runId === runId);
    // IndexedDB 按插入顺序返回；显式按时间排序更稳妥
    rows.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    return rows.slice(0, limit);
  }

  /** 历史累计成功次数（跨任务）：like/favorite/follow/comment */
  async totalsByAction(): Promise<Record<string, number>> {
    const all = await txAll<Record<string, unknown>>('actions', (s) => s.getAll());
    const totals: Record<string, number> = { like: 0, favorite: 0, follow: 0, comment: 0 };
    for (const r of all) {
      if (!['confirmed', 'already'].includes(String(r.outcome))) continue;
      const action = String(r.action);
      totals[action] = (totals[action] ?? 0) + 1;
    }
    return totals;
  }

  async recentRuns(limit = 10): Promise<Array<Record<string, unknown>>> {
    const all = await txAll<Record<string, unknown>>('runs', (s) => s.getAll());
    return all.reverse().slice(0, limit);
  }

  async saveRun(runId: string, stage: number, summary: unknown, startedAt: string): Promise<void> {
    await tx('runs', 'readwrite', (s) => s.put({ runId, stage, summary, startedAt }));
  }

  async finishRun(runId: string, summary: unknown): Promise<void> {
    const run = await tx<Record<string, unknown> | undefined>('runs', 'readonly', (s) => s.get(runId));
    if (run) await tx('runs', 'readwrite', (s) => s.put({ ...run, summary, endedAt: new Date().toISOString() }));
  }

  async exportJson(): Promise<string> {
    const [posts, decisions, actions, drafts, runs] = await Promise.all([
      txAll<unknown>('posts', (s) => s.getAll()),
      txAll<unknown>('decisions', (s) => s.getAll()),
      txAll<unknown>('actions', (s) => s.getAll()),
      txAll<unknown>('drafts', (s) => s.getAll()),
      txAll<unknown>('runs', (s) => s.getAll()),
    ]);
    return JSON.stringify({ posts, decisions, actions, drafts, runs }, null, 2);
  }
}
