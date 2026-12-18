"""SQLite 持久化层。

表结构与方案文档一致；所有写操作在单个事务内完成。
"""

from __future__ import annotations

import hashlib
import os
import sqlite3
from contextlib import contextmanager
from typing import Any, Iterable, Iterator, TYPE_CHECKING

from .schemas import RunReport, parse_iso, utc_now_iso

if TYPE_CHECKING:
    from .lead_schemas import LeadReport

MIGRATIONS: list[str] = [
    """
    CREATE TABLE IF NOT EXISTS account (
      id          TEXT PRIMARY KEY,
      platform    TEXT NOT NULL DEFAULT 'xhs',
      label       TEXT NOT NULL,
      created_at  TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS device (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id   TEXT NOT NULL REFERENCES account(id),
      name         TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      UNIQUE(account_id, name)
    );
    CREATE TABLE IF NOT EXISTS api_token (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      role       TEXT NOT NULL CHECK (role IN ('agent', 'admin')),
      account_id TEXT REFERENCES account(id),
      label      TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      revoked_at TEXT
    );
    CREATE TABLE IF NOT EXISTS run (
      run_id              TEXT PRIMARY KEY,
      account_id          TEXT NOT NULL REFERENCES account(id),
      device_id           INTEGER REFERENCES device(id),
      stage               INTEGER NOT NULL DEFAULT 0,
      status              TEXT NOT NULL,
      started_at          TEXT NOT NULL,
      finished_at         TEXT,
      received_at         TEXT NOT NULL,
      summary_json        TEXT NOT NULL,
      action_counts_json  TEXT NOT NULL,
      config_json         TEXT,
      client_type         TEXT NOT NULL DEFAULT 'node',
      client_version      TEXT NOT NULL DEFAULT 'unknown',
      schema_version      INTEGER NOT NULL DEFAULT 1,
      actions_reported    INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_run_account_started ON run(account_id, started_at);
    CREATE INDEX IF NOT EXISTS idx_run_started ON run(started_at);
    CREATE TABLE IF NOT EXISTS action_event (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id         TEXT NOT NULL REFERENCES run(run_id) ON DELETE CASCADE,
      seq            INTEGER NOT NULL,
      account_id     TEXT NOT NULL,
      post_hash      TEXT NOT NULL,
      post_title     TEXT,
      action         TEXT NOT NULL,
      outcome        TEXT NOT NULL,
      failure_reason TEXT,
      created_at     TEXT NOT NULL,
      UNIQUE(run_id, seq)
    );
    CREATE INDEX IF NOT EXISTS idx_action_run ON action_event(run_id);
    CREATE INDEX IF NOT EXISTS idx_action_account_created ON action_event(account_id, created_at);
    CREATE TABLE IF NOT EXISTS daily_stat (
      account_id TEXT NOT NULL,
      date       TEXT NOT NULL,
      action     TEXT NOT NULL,
      confirmed  INTEGER NOT NULL DEFAULT 0,
      already    INTEGER NOT NULL DEFAULT 0,
      unknown    INTEGER NOT NULL DEFAULT 0,
      failed     INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (account_id, date, action)
    );
    CREATE TABLE IF NOT EXISTS ingest_log (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id       TEXT,
      received_at  TEXT NOT NULL,
      payload_size INTEGER NOT NULL DEFAULT 0,
      result       TEXT NOT NULL
    );
    """,
    # ---- 线索挖掘（独立任务线） ----
    """
    CREATE TABLE IF NOT EXISTS lead (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id        TEXT NOT NULL,
      platform_user_id  TEXT NOT NULL,
      nickname          TEXT NOT NULL DEFAULT '',
      profile_href      TEXT NOT NULL DEFAULT '',
      avatar_url        TEXT,
      bio               TEXT NOT NULL DEFAULT '',
      ip_location       TEXT NOT NULL DEFAULT '',
      followers         INTEGER,
      following         INTEGER,
      likes_collects    INTEGER,
      customer_type     TEXT NOT NULL DEFAULT 'unknown',
      is_ib             INTEGER NOT NULL DEFAULT 0,
      age_band          TEXT NOT NULL DEFAULT 'unknown',
      gender_band       TEXT NOT NULL DEFAULT 'unknown',
      score             INTEGER NOT NULL DEFAULT 0,
      decision          TEXT NOT NULL DEFAULT 'reject',
      status            TEXT NOT NULL DEFAULT 'new',
      reasons_json      TEXT NOT NULL DEFAULT '[]',
      source_post_href  TEXT,
      source_comment    TEXT NOT NULL DEFAULT '',
      followed          INTEGER NOT NULL DEFAULT 0,
      liked_count       INTEGER NOT NULL DEFAULT 0,
      first_seen_at     TEXT NOT NULL,
      last_seen_at      TEXT NOT NULL,
      UNIQUE(account_id, platform_user_id)
    );
    CREATE INDEX IF NOT EXISTS idx_lead_decision ON lead(decision, last_seen_at);
    CREATE INDEX IF NOT EXISTS idx_lead_status ON lead(status);

    CREATE TABLE IF NOT EXISTS lead_interaction (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id        INTEGER NOT NULL REFERENCES lead(id) ON DELETE CASCADE,
      run_id         TEXT NOT NULL,
      action         TEXT NOT NULL,
      target_hash    TEXT NOT NULL DEFAULT '',
      outcome        TEXT NOT NULL,
      created_at     TEXT NOT NULL,
      UNIQUE(run_id, lead_id, action, target_hash)
    );
    CREATE INDEX IF NOT EXISTS idx_lead_action_lead ON lead_interaction(lead_id);
    CREATE INDEX IF NOT EXISTS idx_lead_action_run ON lead_interaction(run_id);

    CREATE TABLE IF NOT EXISTS lead_run (
      run_id       TEXT PRIMARY KEY,
      account_id   TEXT NOT NULL,
      started_at   TEXT NOT NULL,
      finished_at  TEXT,
      received_at  TEXT NOT NULL,
      summary_json TEXT NOT NULL
    );
    """,
    # ---- 帖子互动记录（跨任务去重） ----
    """
    CREATE TABLE IF NOT EXISTS post_interaction (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id    TEXT NOT NULL,
      platform      TEXT NOT NULL DEFAULT 'xhs',
      post_key      TEXT NOT NULL,
      note_id       TEXT,
      title         TEXT NOT NULL DEFAULT '',
      author_name   TEXT NOT NULL DEFAULT '',
      note_href     TEXT,
      actions_json  TEXT NOT NULL DEFAULT '{}',
      first_run_id  TEXT,
      last_run_id   TEXT,
      first_done_at TEXT NOT NULL,
      last_done_at  TEXT NOT NULL,
      UNIQUE(account_id, platform, post_key)
    );
    CREATE INDEX IF NOT EXISTS idx_post_interaction_key ON post_interaction(platform, post_key);
    CREATE INDEX IF NOT EXISTS idx_post_interaction_account_done ON post_interaction(account_id, last_done_at);
    """,
]


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class Database:
    def __init__(self, path: str) -> None:
        self.path = path
        if path != ":memory:":
            parent = os.path.dirname(os.path.abspath(path))
            os.makedirs(parent, exist_ok=True)
        self.conn = sqlite3.connect(path, isolation_level=None, check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA journal_mode = WAL")
        self.conn.execute("PRAGMA foreign_keys = ON")
        self.migrate()

    def migrate(self) -> None:
        # executescript 自带事务语义（隐含 COMMIT），不能再包一层 BEGIN/COMMIT
        for script in MIGRATIONS:
            self.conn.executescript(script)

    @contextmanager
    def transaction(self) -> Iterator[sqlite3.Connection]:
        conn = self.conn
        conn.execute("BEGIN IMMEDIATE")
        try:
            yield conn
        except BaseException:
            conn.execute("ROLLBACK")
            raise
        else:
            conn.execute("COMMIT")

    def close(self) -> None:
        self.conn.close()

    # ---------- 账号 / token ----------

    def ensure_account(self, account_id: str, label: str | None = None, platform: str = "xhs") -> None:
        self.conn.execute(
            "INSERT INTO account (id, platform, label, created_at) VALUES (?, ?, ?, ?) "
            "ON CONFLICT(id) DO UPDATE SET label = excluded.label",
            (account_id, platform, label or account_id, utc_now_iso()),
        )

    def create_token(self, token: str, role: str, account_id: str | None = None, label: str = "") -> None:
        self.conn.execute(
            "INSERT OR IGNORE INTO api_token (token_hash, role, account_id, label, created_at) "
            "VALUES (?, ?, ?, ?, ?)",
            (hash_token(token), role, account_id, label, utc_now_iso()),
        )

    def find_token(self, token: str) -> sqlite3.Row | None:
        return self.conn.execute(
            "SELECT * FROM api_token WHERE token_hash = ? AND revoked_at IS NULL",
            (hash_token(token),),
        ).fetchone()

    def list_accounts(self) -> list[dict[str, Any]]:
        rows = self.conn.execute(
            """
            SELECT a.id, a.platform, a.label, a.created_at,
                   (SELECT MAX(r.started_at) FROM run r WHERE r.account_id = a.id) AS last_run_at,
                   (SELECT COUNT(*) FROM run r WHERE r.account_id = a.id) AS run_count
            FROM account a ORDER BY a.id
            """
        ).fetchall()
        return [dict(row) for row in rows]

    # ---------- 上报 ----------

    def _upsert_device(self, conn: sqlite3.Connection, account_id: str, name: str) -> int:
        now = utc_now_iso()
        conn.execute(
            "INSERT INTO device (account_id, name, last_seen_at) VALUES (?, ?, ?) "
            "ON CONFLICT(account_id, name) DO UPDATE SET last_seen_at = excluded.last_seen_at",
            (account_id, name, now),
        )
        row = conn.execute(
            "SELECT id FROM device WHERE account_id = ? AND name = ?", (account_id, name)
        ).fetchone()
        return int(row["id"])

    def _apply_daily_delta(
        self,
        conn: sqlite3.Connection,
        account_id: str,
        old: Iterable[tuple[str, str, int]] | None,
        new: Iterable[tuple[str, str, int]],
    ) -> None:
        """old/new 为 (date, action, outcome) 列表；先按旧数据回滚再写入新数据。"""

        def bump(items: Iterable[tuple[str, str, str]], sign: int) -> None:
            for date, action, outcome in items:  # type: ignore[misc]
                if outcome not in ("confirmed", "already", "unknown", "failed"):
                    continue
                conn.execute(
                    f"""
                    INSERT INTO daily_stat (account_id, date, action, {outcome})
                    VALUES (?, ?, ?, ?)
                    ON CONFLICT(account_id, date, action) DO UPDATE SET
                      {outcome} = MAX(0, {outcome} + ?)
                    """,
                    (account_id, date, action, sign, sign),
                )

        if old:
            bump(old, -1)
        bump(new, 1)

    def record_report(self, report: RunReport, payload_size: int = 0) -> dict[str, Any]:
        account_id = report.account.accountId
        self.ensure_account(account_id, report.account.label, report.account.platform)
        device_name = report.device.name or "unknown-device"
        received_at = utc_now_iso()

        with self.transaction() as conn:
            device_id = self._upsert_device(conn, account_id, device_name)
            existing = conn.execute(
                "SELECT account_id, actions_reported FROM run WHERE run_id = ?", (report.runId,)
            ).fetchone()

            old_events: list[tuple[str, str, str]] = []
            if existing is not None:
                rows = conn.execute(
                    "SELECT substr(created_at, 1, 10) AS date, action, outcome "
                    "FROM action_event WHERE run_id = ?",
                    (report.runId,),
                ).fetchall()
                old_events = [(r["date"], r["action"], r["outcome"]) for r in rows]
                conn.execute("DELETE FROM action_event WHERE run_id = ?", (report.runId,))

            summary_json = report.summary.model_dump_json()
            counts_json = report.actionCounts.model_dump_json()
            config_json = (
                __import__("json").dumps(report.configSnapshot, ensure_ascii=False)
                if report.configSnapshot is not None
                else None
            )

            conn.execute(
                """
                INSERT INTO run (run_id, account_id, device_id, stage, status, started_at, finished_at,
                                 received_at, summary_json, action_counts_json, config_json,
                                 client_type, client_version, schema_version, actions_reported)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(run_id) DO UPDATE SET
                  device_id = excluded.device_id,
                  stage = excluded.stage,
                  status = excluded.status,
                  finished_at = excluded.finished_at,
                  received_at = excluded.received_at,
                  summary_json = excluded.summary_json,
                  action_counts_json = excluded.action_counts_json,
                  config_json = excluded.config_json,
                  client_type = excluded.client_type,
                  client_version = excluded.client_version,
                  schema_version = excluded.schema_version,
                  actions_reported = excluded.actions_reported
                """,
                (
                    report.runId,
                    account_id,
                    device_id,
                    report.stage,
                    report.status,
                    parse_iso(report.startedAt).isoformat(),
                    parse_iso(report.finishedAt).isoformat() if report.finishedAt else None,
                    received_at,
                    summary_json,
                    counts_json,
                    config_json,
                    report.client.type,
                    report.client.version,
                    report.schemaVersion,
                    len(report.actions),
                ),
            )

            new_events: list[tuple[str, str, str]] = []
            for seq, event in enumerate(report.actions):
                created_at = parse_iso(event.createdAt).isoformat() if event.createdAt else received_at
                conn.execute(
                    """
                    INSERT INTO action_event (run_id, seq, account_id, post_hash, post_title,
                                              action, outcome, failure_reason, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        report.runId,
                        seq,
                        account_id,
                        event.postHash,
                        event.postTitle,
                        event.action,
                        event.outcome,
                        event.failureReason,
                        created_at,
                    ),
                )
                new_events.append((created_at[:10], event.action, event.outcome))

            self._apply_daily_delta(conn, account_id, old_events, new_events)

            conn.execute(
                "INSERT INTO ingest_log (run_id, received_at, payload_size, result) VALUES (?, ?, ?, ?)",
                (report.runId, received_at, payload_size, "updated" if existing else "inserted"),
            )

        return {
            "ok": True,
            "runId": report.runId,
            "duplicate": existing is not None,
            "actionsStored": len(report.actions),
        }

    # ---------- 查询 ----------

    def list_runs(
        self,
        *,
        account: str | None = None,
        status: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> dict[str, Any]:
        where: list[str] = []
        params: list[Any] = []
        if account:
            where.append("r.account_id = ?")
            params.append(account)
        if status:
            where.append("r.status = ?")
            params.append(status)
        if date_from:
            where.append("r.started_at >= ?")
            params.append(parse_iso(date_from).isoformat())
        if date_to:
            where.append("r.started_at < ?")
            params.append(parse_iso(date_to).isoformat())
        clause = f"WHERE {' AND '.join(where)}" if where else ""
        total = self.conn.execute(f"SELECT COUNT(*) AS n FROM run r {clause}", params).fetchone()["n"]
        page = max(1, page)
        page_size = min(200, max(1, page_size))
        rows = self.conn.execute(
            f"""
            SELECT r.run_id, r.account_id, a.label AS account_label, r.status, r.stage,
                   r.started_at, r.finished_at, r.received_at, r.summary_json,
                   r.action_counts_json, r.client_type, r.client_version, r.actions_reported
            FROM run r JOIN account a ON a.id = r.account_id
            {clause}
            ORDER BY r.started_at DESC
            LIMIT ? OFFSET ?
            """,
            [*params, page_size, (page - 1) * page_size],
        ).fetchall()
        return {
            "total": total,
            "page": page,
            "pageSize": page_size,
            "items": [self._run_row(row) for row in rows],
        }

    @staticmethod
    def _run_row(row: sqlite3.Row) -> dict[str, Any]:
        import json

        item = dict(row)
        item["summary"] = json.loads(item.pop("summary_json"))
        item["actionCounts"] = json.loads(item.pop("action_counts_json"))
        return item

    def get_run(self, run_id: str, action_limit: int = 500) -> dict[str, Any] | None:
        row = self.conn.execute(
            "SELECT r.*, a.label AS account_label FROM run r JOIN account a ON a.id = r.account_id "
            "WHERE r.run_id = ?",
            (run_id,),
        ).fetchone()
        if row is None:
            return None
        item = self._run_row(row)
        item["configSnapshot"] = __import__("json").loads(item.pop("config_json")) if item.get("config_json") else None
        actions = self.conn.execute(
            "SELECT seq, post_hash, post_title, action, outcome, failure_reason, created_at "
            "FROM action_event WHERE run_id = ? ORDER BY seq LIMIT ?",
            (run_id, action_limit),
        ).fetchall()
        item["actions"] = [dict(a) for a in actions]
        return item

    def list_actions(
        self,
        *,
        account: str | None = None,
        action: str | None = None,
        outcome: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> dict[str, Any]:
        where: list[str] = []
        params: list[Any] = []
        if account:
            where.append("account_id = ?")
            params.append(account)
        if action:
            where.append("action = ?")
            params.append(action)
        if outcome:
            where.append("outcome = ?")
            params.append(outcome)
        if date_from:
            where.append("created_at >= ?")
            params.append(parse_iso(date_from).isoformat())
        if date_to:
            where.append("created_at < ?")
            params.append(parse_iso(date_to).isoformat())
        clause = f"WHERE {' AND '.join(where)}" if where else ""
        total = self.conn.execute(f"SELECT COUNT(*) AS n FROM action_event {clause}", params).fetchone()["n"]
        page = max(1, page)
        page_size = min(500, max(1, page_size))
        rows = self.conn.execute(
            f"SELECT * FROM action_event {clause} ORDER BY id DESC LIMIT ? OFFSET ?",
            [*params, page_size, (page - 1) * page_size],
        ).fetchall()
        return {"total": total, "page": page, "pageSize": page_size, "items": [dict(r) for r in rows]}

    def stats_overview(self, *, account: str | None = None, date_from: str | None = None) -> dict[str, Any]:
        params: list[Any] = []
        where = ""
        if date_from:
            where = "WHERE r.started_at >= ?"
            params.append(parse_iso(date_from).isoformat())
        if account:
            where += (" AND" if where else "WHERE") + " r.account_id = ?"
            params.append(account)
        row = self.conn.execute(
            f"""
            SELECT COUNT(*) AS runs,
                   COALESCE(SUM(json_extract(r.summary_json, '$.actionsConfirmed')), 0) AS actions_confirmed,
                   COALESCE(SUM(json_extract(r.summary_json, '$.actionsUnknown')), 0) AS actions_unknown,
                   COALESCE(SUM(json_extract(r.summary_json, '$.actionsFailed')), 0) AS actions_failed,
                   COALESCE(SUM(json_extract(r.summary_json, '$.cardsScanned')), 0) AS cards_scanned,
                   COALESCE(SUM(json_extract(r.summary_json, '$.draftsCreated')), 0) AS drafts_created
            FROM run r {where}
            """,
            params,
        ).fetchone()
        totals = self.conn.execute(
            f"""
            SELECT e.action, e.outcome, COUNT(*) AS n
            FROM action_event e JOIN run r ON r.run_id = e.run_id
            {where.replace('r.started_at', 'r.started_at') if where else ''}
            GROUP BY e.action, e.outcome
            """,
            params,
        ).fetchall()
        by_action: dict[str, dict[str, int]] = {}
        for t in totals:
            by_action.setdefault(t["action"], {})[t["outcome"]] = t["n"]
        return {**dict(row), "byAction": by_action}

    def stats_daily(
        self,
        *,
        account: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
    ) -> list[dict[str, Any]]:
        where: list[str] = []
        params: list[Any] = []
        if account:
            where.append("account_id = ?")
            params.append(account)
        if date_from:
            where.append("date >= ?")
            params.append(parse_iso(date_from).date().isoformat())
        if date_to:
            where.append("date < ?")
            params.append(parse_iso(date_to).date().isoformat())
        clause = f"WHERE {' AND '.join(where)}" if where else ""
        rows = self.conn.execute(
            f"""
            SELECT date, action, SUM(confirmed) AS confirmed, SUM(already) AS already,
                   SUM(unknown) AS unknown, SUM(failed) AS failed
            FROM daily_stat {clause}
            GROUP BY date, action ORDER BY date, action
            """,
            params,
        ).fetchall()
        return [dict(r) for r in rows]

    # ---------- 线索挖掘 ----------

    def record_lead_report(self, report: "LeadReport", payload_size: int = 0) -> dict[str, Any]:
        """线索上报：按 (account_id, platform_user_id) upsert，互动明细按唯一键去重。"""
        account_id = report.account.accountId
        self.ensure_account(account_id, report.account.label, report.account.platform)
        received_at = utc_now_iso()
        stored = 0
        interactions = 0
        with self.transaction() as conn:
            for lead in report.leads:
                first_seen = parse_iso(lead.createdAt).isoformat() if lead.createdAt else received_at
                last_seen = parse_iso(lead.updatedAt).isoformat() if lead.updatedAt else received_at
                conn.execute(
                    """
                    INSERT INTO lead (account_id, platform_user_id, nickname, profile_href, avatar_url, bio,
                                      ip_location, followers, following, likes_collects, customer_type, is_ib,
                                      age_band, gender_band, score, decision, status, reasons_json,
                                      source_post_href, source_comment, followed, liked_count,
                                      first_seen_at, last_seen_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(account_id, platform_user_id) DO UPDATE SET
                      nickname = excluded.nickname,
                      profile_href = excluded.profile_href,
                      avatar_url = excluded.avatar_url,
                      bio = excluded.bio,
                      ip_location = excluded.ip_location,
                      followers = excluded.followers,
                      following = excluded.following,
                      likes_collects = excluded.likes_collects,
                      customer_type = excluded.customer_type,
                      is_ib = excluded.is_ib,
                      age_band = excluded.age_band,
                      gender_band = excluded.gender_band,
                      score = excluded.score,
                      decision = excluded.decision,
                      -- 已关注/已复核状态不被较低状态覆盖
                      status = CASE WHEN lead.status IN ('followed') THEN lead.status ELSE excluded.status END,
                      reasons_json = excluded.reasons_json,
                      source_post_href = COALESCE(excluded.source_post_href, lead.source_post_href),
                      source_comment = excluded.source_comment,
                      followed = MAX(lead.followed, excluded.followed),
                      liked_count = MAX(lead.liked_count, excluded.liked_count),
                      last_seen_at = excluded.last_seen_at
                    """,
                    (
                        account_id, lead.platformUserId, lead.nickname, lead.profileHref, lead.avatarUrl,
                        lead.bio, lead.ipLocation, lead.followers, lead.following, lead.likesAndCollects,
                        lead.customerType, 1 if lead.isIb else 0, lead.ageBand, lead.genderBand, lead.score,
                        lead.decision, lead.status, __import__("json").dumps(lead.reasons, ensure_ascii=False),
                        lead.sourcePostHref, lead.sourceCommentSnippet, 1 if lead.followed else 0,
                        lead.likedCount, first_seen, last_seen,
                    ),
                )
                stored += 1
            lead_ids = {
                row["platform_user_id"]: row["id"]
                for row in conn.execute(
                    "SELECT id, platform_user_id FROM lead WHERE account_id = ?", (account_id,)
                ).fetchall()
            }
            for item in report.interactions:
                platform_user_id = item.platformUserId or item.leadKey.split(":", 1)[-1]
                lead_id = lead_ids.get(platform_user_id)
                if lead_id is None:
                    continue
                cursor = conn.execute(
                    """
                    INSERT OR IGNORE INTO lead_interaction (lead_id, run_id, action, target_hash, outcome, created_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        lead_id, report.runId, item.action, item.targetHash, item.outcome,
                        parse_iso(item.createdAt).isoformat() if item.createdAt else received_at,
                    ),
                )
                interactions += cursor.rowcount
            conn.execute(
                """
                INSERT INTO lead_run (run_id, account_id, started_at, finished_at, received_at, summary_json)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(run_id) DO UPDATE SET
                  finished_at = excluded.finished_at, received_at = excluded.received_at,
                  summary_json = excluded.summary_json
                """,
                (
                    report.runId, account_id, parse_iso(report.startedAt).isoformat(),
                    parse_iso(report.finishedAt).isoformat() if report.finishedAt else None,
                    received_at, report.summary.model_dump_json(),
                ),
            )
        return {"ok": True, "runId": report.runId, "leadsStored": stored, "interactionsStored": interactions}

    def list_leads(
        self,
        *,
        decision: str | None = None,
        status: str | None = None,
        account: str | None = None,
        followed: str | None = None,
        q: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> dict[str, Any]:
        where: list[str] = []
        params: list[Any] = []
        if decision:
            where.append("decision = ?")
            params.append(decision)
        if status:
            where.append("status = ?")
            params.append(status)
        if account:
            where.append("account_id = ?")
            params.append(account)
        if followed == "yes":
            where.append("followed = 1")
        elif followed == "no":
            where.append("followed = 0")
        if q:
            where.append("(nickname LIKE ? OR bio LIKE ? OR platform_user_id = ?)")
            like = f"%{q}%"
            params.extend([like, like, q])
        if date_from:
            where.append("last_seen_at >= ?")
            params.append(parse_iso(date_from).isoformat())
        if date_to:
            where.append("last_seen_at < ?")
            params.append(parse_iso(date_to).isoformat())
        clause = f"WHERE {' AND '.join(where)}" if where else ""
        total = self.conn.execute(f"SELECT COUNT(*) AS n FROM lead {clause}", params).fetchone()["n"]
        page = max(1, page)
        page_size = min(200, max(1, page_size))
        rows = self.conn.execute(
            f"SELECT * FROM lead {clause} ORDER BY last_seen_at DESC LIMIT ? OFFSET ?",
            [*params, page_size, (page - 1) * page_size],
        ).fetchall()
        items = []
        for row in rows:
            item = dict(row)
            item["reasons"] = __import__("json").loads(item.pop("reasons_json") or "[]")
            item["followed"] = bool(item["followed"])
            item["is_ib"] = bool(item["is_ib"])
            items.append(item)
        return {"total": total, "page": page, "pageSize": page_size, "items": items}

    def get_lead(self, lead_id: int) -> dict[str, Any] | None:
        row = self.conn.execute("SELECT * FROM lead WHERE id = ?", (lead_id,)).fetchone()
        if row is None:
            return None
        item = dict(row)
        item["reasons"] = __import__("json").loads(item.pop("reasons_json") or "[]")
        item["followed"] = bool(item["followed"])
        item["is_ib"] = bool(item["is_ib"])
        item["interactions"] = [
            dict(r)
            for r in self.conn.execute(
                "SELECT run_id, action, target_hash, outcome, created_at FROM lead_interaction "
                "WHERE lead_id = ? ORDER BY created_at DESC LIMIT 200",
                (lead_id,),
            ).fetchall()
        ]
        return item

    def update_lead(self, lead_id: int, *, status: str | None = None, note: str | None = None) -> bool:
        sets: list[str] = []
        params: list[Any] = []
        if status:
            if status not in ("new", "qualified", "maybe", "rejected", "followed", "blocked", "replied"):
                return False
            sets.append("status = ?")
            params.append(status)
        if note is not None:
            row = self.conn.execute("SELECT reasons_json FROM lead WHERE id = ?", (lead_id,)).fetchone()
            if row is None:
                return False
            reasons = __import__("json").loads(row["reasons_json"] or "[]")
            reasons.append(f"[人工备注] {note[:500]}")
            sets.append("reasons_json = ?")
            params.append(__import__("json").dumps(reasons, ensure_ascii=False))
        if not sets:
            return False
        sets.append("last_seen_at = last_seen_at")
        params.append(lead_id)
        cursor = self.conn.execute(f"UPDATE lead SET {', '.join(sets)} WHERE id = ?", params)
        return cursor.rowcount > 0

    def lead_stats(self) -> dict[str, Any]:
        row = self.conn.execute(
            """
            SELECT COUNT(*) AS leads,
                   SUM(CASE WHEN decision = 'target' THEN 1 ELSE 0 END) AS targets,
                   SUM(CASE WHEN decision = 'maybe' THEN 1 ELSE 0 END) AS maybe,
                   SUM(CASE WHEN decision = 'reject' THEN 1 ELSE 0 END) AS rejected,
                   SUM(CASE WHEN followed = 1 THEN 1 ELSE 0 END) AS followed,
                   SUM(CASE WHEN is_ib = 1 THEN 1 ELSE 0 END) AS ib,
                   SUM(liked_count) AS liked
            FROM lead
            """
        ).fetchone()
        by_decision = self.conn.execute(
            "SELECT decision, COUNT(*) AS n FROM lead GROUP BY decision"
        ).fetchall()
        return {**dict(row), "byDecision": {r["decision"]: r["n"] for r in by_decision}}

    # ---------- 帖子互动记录（跨任务去重） ----------

    def record_post_interactions(
        self, account_id: str, items: list, run_id: str | None = None, payload_size: int = 0
    ) -> dict[str, Any]:
        """幂等写入：按 (account_id, platform, post_key) upsert，actions 取并集。"""
        self.ensure_account(account_id)
        received_at = utc_now_iso()
        stored = 0
        with self.transaction() as conn:
            for item in items:
                done_at = parse_iso(item.doneAt).isoformat() if item.doneAt else received_at
                row = conn.execute(
                    "SELECT id, actions_json FROM post_interaction "
                    "WHERE account_id = ? AND platform = 'xhs' AND post_key = ?",
                    (account_id, item.postKey),
                ).fetchone()
                if row is None:
                    conn.execute(
                        """
                        INSERT INTO post_interaction (account_id, platform, post_key, note_id, title,
                                                      author_name, note_href, actions_json, first_run_id,
                                                      last_run_id, first_done_at, last_done_at)
                        VALUES (?, 'xhs', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            account_id, item.postKey, item.noteId, item.title, item.authorName,
                            item.noteHref, __import__("json").dumps(item.actions, ensure_ascii=False),
                            run_id, run_id, done_at, done_at,
                        ),
                    )
                else:
                    old = __import__("json").loads(row["actions_json"] or "{}")
                    merged = {**old, **item.actions}
                    conn.execute(
                        """
                        UPDATE post_interaction SET
                          actions_json = ?, last_done_at = MAX(last_done_at, ?),
                          note_id = COALESCE(?, note_id), title = CASE WHEN ? <> '' THEN ? ELSE title END,
                          author_name = CASE WHEN ? <> '' THEN ? ELSE author_name END,
                          note_href = COALESCE(?, note_href), last_run_id = COALESCE(?, last_run_id)
                        WHERE id = ?
                        """,
                        (
                            __import__("json").dumps(merged, ensure_ascii=False), done_at,
                            item.noteId, item.title, item.title,
                            item.authorName, item.authorName,
                            item.noteHref, run_id, row["id"],
                        ),
                    )
                stored += 1
            conn.execute(
                "INSERT INTO ingest_log (run_id, received_at, payload_size, result) VALUES (?, ?, ?, ?)",
                (run_id, received_at, payload_size, "post_interactions"),
            )
        return {"ok": True, "stored": stored}

    def check_post_interactions(self, account_id: str, post_keys: list[str]) -> dict[str, Any]:
        """返回给定 postKey 中已互动过的帖子及其动作。"""
        if not post_keys:
            return {"done": {}}
        placeholders = ",".join("?" for _ in post_keys)
        rows = self.conn.execute(
            f"SELECT post_key, actions_json, last_done_at FROM post_interaction "
            f"WHERE account_id = ? AND platform = 'xhs' AND post_key IN ({placeholders})",
            [account_id, *post_keys],
        ).fetchall()
        return {
            "done": {
                r["post_key"]: {
                    "actions": __import__("json").loads(r["actions_json"] or "{}"),
                    "lastDoneAt": r["last_done_at"],
                }
                for r in rows
            }
        }

    def list_post_interactions(
        self,
        *,
        account: str | None = None,
        q: str | None = None,
        date_from: str | None = None,
        date_to: str | None = None,
        page: int = 1,
        page_size: int = 50,
    ) -> dict[str, Any]:
        where: list[str] = []
        params: list[Any] = []
        if account:
            where.append("account_id = ?")
            params.append(account)
        if q:
            where.append("(post_key = ? OR title LIKE ? OR author_name LIKE ?)")
            params.extend([q, f"%{q}%", f"%{q}%"])
        if date_from:
            where.append("last_done_at >= ?")
            params.append(parse_iso(date_from).isoformat())
        if date_to:
            where.append("last_done_at < ?")
            params.append(parse_iso(date_to).isoformat())
        clause = f"WHERE {' AND '.join(where)}" if where else ""
        total = self.conn.execute(
            f"SELECT COUNT(*) AS n FROM post_interaction {clause}", params
        ).fetchone()["n"]
        page = max(1, page)
        page_size = min(200, max(1, page_size))
        rows = self.conn.execute(
            f"SELECT * FROM post_interaction {clause} ORDER BY last_done_at DESC LIMIT ? OFFSET ?",
            [*params, page_size, (page - 1) * page_size],
        ).fetchall()
        items = []
        for row in rows:
            item = dict(row)
            item["actions"] = __import__("json").loads(item.pop("actions_json") or "{}")
            items.append(item)
        return {"total": total, "page": page, "pageSize": page_size, "items": items}

    def delete_post_interaction(self, post_key: str, account_id: str | None = None) -> int:
        """人工解除记录（允许重新互动）；可按账号限定。"""
        with self.transaction() as conn:
            if account_id:
                cursor = conn.execute(
                    "DELETE FROM post_interaction WHERE post_key = ? AND account_id = ?",
                    (post_key, account_id),
                )
            else:
                cursor = conn.execute("DELETE FROM post_interaction WHERE post_key = ?", (post_key,))
        return cursor.rowcount

    def prune(self, retention_days: int) -> dict[str, int]:
        from datetime import timedelta

        cutoff = (parse_iso(utc_now_iso()) - timedelta(days=retention_days)).isoformat()
        with self.transaction() as conn:
            deleted_actions = conn.execute(
                "DELETE FROM action_event WHERE created_at < ?", (cutoff,)
            ).rowcount
            deleted_logs = conn.execute(
                "DELETE FROM ingest_log WHERE received_at < ?", (cutoff,)
            ).rowcount
        return {"actionEvents": deleted_actions, "ingestLogs": deleted_logs}
