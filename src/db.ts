import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import type { AIDecision, ActionOutcome, ActionType, FeedCard, PostType } from './types';

/**
 * 本地 SQLite 审计库（方案第 6 节）：
 * - post_record     去重与帖子状态
 * - decision_record AI 判定记录（模型/分数/理由/风险）
 * - action_record   动作执行记录（点击前后状态/确认结果）
 * - run_record      每次任务汇总
 * - draft_comment   评论草稿（人工审核后手动发布）
 */
export class AuditStore {
  readonly db: Database.Database;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.db = new Database(path.join(dataDir, 'audit.db'));
    this.db.pragma('journal_mode = WAL');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS post_record (
        text_hash     TEXT PRIMARY KEY,
        title         TEXT NOT NULL,
        author_name   TEXT NOT NULL,
        author_href   TEXT,
        note_href     TEXT,
        status        TEXT NOT NULL DEFAULT 'seen',
        first_seen_at TEXT NOT NULL,
        last_seen_at  TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS decision_record (
        id                 INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id             TEXT NOT NULL,
        text_hash          TEXT NOT NULL,
        model              TEXT NOT NULL,
        prompt_version     TEXT NOT NULL,
        relevance_score    REAL NOT NULL,
        confidence         REAL NOT NULL,
        post_type          TEXT NOT NULL,
        topics             TEXT NOT NULL,
        suggested_actions  TEXT NOT NULL,
        risk_flags         TEXT NOT NULL,
        reason             TEXT NOT NULL,
        raw_json           TEXT NOT NULL,
        created_at         TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS action_record (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id        TEXT NOT NULL,
        text_hash     TEXT NOT NULL,
        action        TEXT NOT NULL,
        state_before  TEXT,
        state_after   TEXT,
        outcome       TEXT NOT NULL,
        failure_reason TEXT,
        created_at    TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS run_record (
        run_id     TEXT PRIMARY KEY,
        stage      INTEGER NOT NULL,
        summary    TEXT NOT NULL,
        started_at TEXT NOT NULL,
        ended_at   TEXT
      );
      CREATE TABLE IF NOT EXISTS draft_comment (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id     TEXT NOT NULL,
        text_hash  TEXT NOT NULL,
        post_title TEXT NOT NULL,
        note_href  TEXT,
        draft      TEXT NOT NULL,
        status     TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_action_run ON action_record(run_id);
      CREATE INDEX IF NOT EXISTS idx_decision_hash ON decision_record(text_hash);
      CREATE INDEX IF NOT EXISTS idx_action_hash ON action_record(text_hash);
    `);
  }

  /** 返回 false 表示该帖子已处理过（去重） */
  registerPost(card: FeedCard, textHash: string): boolean {
    const now = new Date().toISOString();
    const existing = this.db
      .prepare('SELECT 1 FROM post_record WHERE text_hash = ?')
      .get(textHash);
    if (existing) {
      this.db
        .prepare('UPDATE post_record SET last_seen_at = ? WHERE text_hash = ?')
        .run(now, textHash);
      return false;
    }
    this.db
      .prepare(
        `INSERT INTO post_record (text_hash, title, author_name, author_href, note_href, first_seen_at, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(textHash, card.title, card.authorName, card.authorHref, card.noteHref, now, now);
    return true;
  }

  updatePostStatus(textHash: string, status: string): void {
    this.db.prepare('UPDATE post_record SET status = ? WHERE text_hash = ?').run(status, textHash);
  }

  saveDecision(runId: string, textHash: string, model: string, promptVersion: string, decision: AIDecision): void {
    this.db
      .prepare(
        `INSERT INTO decision_record
         (run_id, text_hash, model, prompt_version, relevance_score, confidence, post_type,
          topics, suggested_actions, risk_flags, reason, raw_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        runId,
        textHash,
        model,
        promptVersion,
        decision.relevance_score,
        decision.confidence,
        decision.post_type,
        JSON.stringify(decision.topics),
        JSON.stringify(decision.suggested_actions),
        JSON.stringify(decision.risk_flags),
        decision.reason,
        JSON.stringify(decision),
        new Date().toISOString(),
      );
  }

  saveAction(
    runId: string,
    textHash: string,
    action: ActionType,
    outcome: ActionOutcome,
    stateBefore: string | null,
    stateAfter: string | null,
    failureReason?: string,
  ): void {
    this.db
      .prepare(
        `INSERT INTO action_record (run_id, text_hash, action, state_before, state_after, outcome, failure_reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(runId, textHash, action, stateBefore, stateAfter, outcome, failureReason ?? null, new Date().toISOString());
  }

  /** 当日成功动作计数（用于日配额） */
  countActionsToday(action: ActionType): number {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS n FROM action_record
         WHERE action = ? AND outcome IN ('confirmed', 'already') AND created_at >= ?`,
      )
      .get(action, since.toISOString()) as { n: number };
    return row.n;
  }

  /** 当日已发布评论数（用于评论日上限） */
  countCommentsToday(): number {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    const row = this.db
      .prepare(
        `SELECT COUNT(*) AS n FROM action_record
         WHERE action = 'comment' AND outcome IN ('confirmed', 'already') AND created_at >= ?`,
      )
      .get(since.toISOString()) as { n: number };
    return row.n;
  }

  /** 记录一次评论发布结果（沿用 action_record，action='comment'） */
  saveComment(runId: string, textHash: string, outcome: ActionOutcome): void {
    this.saveAction(runId, textHash, 'comment' as ActionType, outcome, null, null);
  }

  /** 最近一次成功动作的时间（用于冷却） */
  lastActionAt(action: ActionType): number | null {
    const row = this.db
      .prepare(
        `SELECT created_at FROM action_record
         WHERE action = ? AND outcome = 'confirmed'
         ORDER BY id DESC LIMIT 1`,
      )
      .get(action) as { created_at: string } | undefined;
    return row ? Date.parse(row.created_at) : null;
  }

  saveDraft(runId: string, textHash: string, postTitle: string, noteHref: string | null, draft: string): void {
    this.db
      .prepare(
        `INSERT INTO draft_comment (run_id, text_hash, post_title, note_href, draft, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(runId, textHash, postTitle, noteHref, draft, new Date().toISOString());
  }

  listDrafts(status = 'pending'): Array<Record<string, unknown>> {
    return this.db
      .prepare('SELECT * FROM draft_comment WHERE status = ? ORDER BY id DESC')
      .all(status) as Array<Record<string, unknown>>;
  }

  setDraftStatus(id: number, status: 'used' | 'discarded'): void {
    this.db.prepare('UPDATE draft_comment SET status = ? WHERE id = ?').run(status, id);
  }

  saveRun(runId: string, stage: number, summary: unknown, startedAt: string): void {
    this.db
      .prepare('INSERT INTO run_record (run_id, stage, summary, started_at) VALUES (?, ?, ?, ?)')
      .run(runId, stage, JSON.stringify(summary), startedAt);
  }

  finishRun(runId: string, summary: unknown): void {
    this.db
      .prepare('UPDATE run_record SET summary = ?, ended_at = ? WHERE run_id = ?')
      .run(JSON.stringify(summary), new Date().toISOString(), runId);
  }

  recentRuns(limit = 10): Array<Record<string, unknown>> {
    return this.db
      .prepare('SELECT * FROM run_record ORDER BY started_at DESC LIMIT ?')
      .all(limit) as Array<Record<string, unknown>>;
  }

  recentActions(limit = 50): Array<Record<string, unknown>> {
    return this.db
      .prepare('SELECT * FROM action_record ORDER BY id DESC LIMIT ?')
      .all(limit) as Array<Record<string, unknown>>;
  }

  /** 某次运行的动作明细（上报管理后台用），按执行顺序返回。 */
  listActionsByRun(runId: string, limit = 5000): Array<Record<string, unknown>> {
    return this.db
      .prepare('SELECT * FROM action_record WHERE run_id = ? ORDER BY id LIMIT ?')
      .all(runId, limit) as Array<Record<string, unknown>>;
  }

  /** 历史累计成功次数（跨任务） */
  totalsByAction(): Record<string, number> {
    const rows = this.db
      .prepare(
        `SELECT action, COUNT(*) AS n FROM action_record
         WHERE outcome IN ('confirmed', 'already') GROUP BY action`,
      )
      .all() as Array<{ action: string; n: number }>;
    const totals: Record<string, number> = { like: 0, favorite: 0, follow: 0, comment: 0 };
    for (const row of rows) totals[row.action] = row.n;
    return totals;
  }

  close(): void {
    this.db.close();
  }
}

export function ensureDir(dir: string): string {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function postTypeLabel(t: PostType): string {
  const labels: Record<PostType, string> = {
    tutorial: '教程',
    experience: '经验分享',
    ad: '广告',
    giveaway: '抽奖',
    controversial: '争议话题',
    other: '其他',
  };
  return labels[t];
}
