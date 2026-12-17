"""SQLite 持久化层。

表结构与方案文档一致；所有写操作在单个事务内完成。
"""

from __future__ import annotations

import hashlib
import os
import sqlite3
from contextlib import contextmanager
from typing import Any, Iterable, Iterator

from .schemas import RunReport, parse_iso, utc_now_iso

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
