/**
 * IndexedDB 审计库（扩展版）。
 * 表结构与 Node 版 db.ts 保持一致，接口兼容 PolicyEngine 所需的最小面。
 */
import type { AIDecision, ActionOutcome, ActionType } from '../../../src/types';
import type { AuditPort } from './audit-port';

const DB_NAME = 'xhs-ai-companion';
// v2：新增 post_interactions（跨任务帖子去重）
const DB_VERSION = 2;
const STORES = ['posts', 'decisions', 'actions', 'runs', 'drafts', 'post_interactions'] as const;

/** 帖子互动记录：按 postKey 去重，actions 做并集合并 */
export interface PostInteractionRecord {
  postKey: string;
  noteId: string | null;
  title: string;
  authorName: string;
  noteHref: string | null;
  actions: Record<string, boolean>;
  firstDoneAt: string;
  lastDoneAt: string;
  /** 已同步到服务器的最近时间；未同步为 null */
  syncedAt: string | null;
}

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
      if (!db.objectStoreNames.contains('post_interactions')) db.createObjectStore('post_interactions', { keyPath: 'postKey' });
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
    const [posts, decisions, actions, drafts, runs, interactions] = await Promise.all([
      txAll<unknown>('posts', (s) => s.getAll()),
      txAll<unknown>('decisions', (s) => s.getAll()),
      txAll<unknown>('actions', (s) => s.getAll()),
      txAll<unknown>('drafts', (s) => s.getAll()),
      txAll<unknown>('runs', (s) => s.getAll()),
      txAll<unknown>('post_interactions', (s) => s.getAll()),
    ]);
    return JSON.stringify({ posts, decisions, actions, drafts, runs, interactions }, null, 2);
  }

  // ---- 帖子互动记录（跨任务去重） ----

  async getPostInteraction(postKey: string): Promise<PostInteractionRecord | null> {
    const row = await tx<PostInteractionRecord | undefined>('post_interactions', 'readonly', (s) => s.get(postKey));
    return row ?? null;
  }

  /** 是否已互动过（整帖跳过判定） */
  async hasInteracted(postKey: string): Promise<boolean> {
    return (await this.getPostInteraction(postKey)) !== null;
  }

  /**
   * 记录一次互动：不存在则新建；已存在则合并 actions（并集），保留首次时间。
   * 返回值用于加入同步 outbox。
   */
  async recordPostInteraction(
    record: Omit<PostInteractionRecord, 'firstDoneAt' | 'lastDoneAt' | 'syncedAt'> & { doneAt?: string },
  ): Promise<PostInteractionRecord> {
    const doneAt = record.doneAt ?? new Date().toISOString();
    const existing = await this.getPostInteraction(record.postKey);
    const merged: PostInteractionRecord = existing
      ? {
          ...existing,
          title: record.title || existing.title,
          authorName: record.authorName || existing.authorName,
          noteHref: record.noteHref ?? existing.noteHref,
          noteId: record.noteId ?? existing.noteId,
          actions: { ...existing.actions, ...record.actions },
          lastDoneAt: doneAt,
        }
      : {
          postKey: record.postKey,
          noteId: record.noteId,
          title: record.title,
          authorName: record.authorName,
          noteHref: record.noteHref,
          actions: { ...record.actions },
          firstDoneAt: doneAt,
          lastDoneAt: doneAt,
          syncedAt: null,
        };
    await tx('post_interactions', 'readwrite', (s) => s.put(merged));
    return merged;
  }

  /** 未同步的互动记录（同步 outbox 补报用） */
  async listUnsyncedInteractions(limit = 500): Promise<PostInteractionRecord[]> {
    const all = await txAll<PostInteractionRecord>('post_interactions', (s) => s.getAll());
    return all.filter((r) => !r.syncedAt).slice(0, limit);
  }

  async markInteractionSynced(postKey: string, syncedAt = new Date().toISOString()): Promise<void> {
    const row = await this.getPostInteraction(postKey);
    if (row) await tx('post_interactions', 'readwrite', (s) => s.put({ ...row, syncedAt }));
  }

  /**
   * 合并服务器返回的已互动集合：本地没有的写入（视为已同步），已有的只补字段。
   * 返回新增（被跳过）的帖子数。
   */
  async mergeRemoteInteractions(
    remote: Record<string, { actions?: Record<string, boolean>; lastDoneAt?: string }>,
  ): Promise<number> {
    const entries = Object.entries(remote);
    if (!entries.length) return 0;
    const db = await openDB();
    let added = 0;
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('post_interactions', 'readwrite');
      const store = transaction.objectStore('post_interactions');
      for (const [postKey, info] of entries) {
        const getReq = store.get(postKey);
        getReq.onsuccess = () => {
          const existing = getReq.result as PostInteractionRecord | undefined;
          if (existing) {
            store.put({
              ...existing,
              actions: { ...existing.actions, ...(info.actions ?? {}) },
              syncedAt: existing.syncedAt ?? info.lastDoneAt ?? new Date().toISOString(),
            });
          } else {
            added += 1;
            const at = info.lastDoneAt ?? new Date().toISOString();
            store.put({
              postKey, noteId: postKey.startsWith('xhs:') ? postKey.slice(4) : null,
              title: '', authorName: '', noteHref: null,
              actions: { ...(info.actions ?? {}) },
              firstDoneAt: at, lastDoneAt: at, syncedAt: at,
            } satisfies PostInteractionRecord);
          }
        };
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
    return added;
  }
}
