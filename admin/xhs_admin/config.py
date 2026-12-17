"""后台配置：全部来自环境变量，便于 VPS 上通过 docker compose 注入。"""

from __future__ import annotations

import os
from dataclasses import dataclass, field


def _env_int(name: str, default: int) -> int:
    raw = os.environ.get(name)
    if raw is None or raw.strip() == "":
        return default
    return int(raw)


def _env_str(name: str, default: str) -> str:
    raw = os.environ.get(name)
    return default if raw is None else raw


def parse_accounts(raw: str) -> dict[str, str]:
    """解析 "acc-01:账号A,acc-02:账号B" 为 {accountId: label}。"""
    result: dict[str, str] = {}
    for part in raw.split(","):
        part = part.strip()
        if not part:
            continue
        if ":" in part:
            account_id, label = part.split(":", 1)
        else:
            account_id, label = part, part
        account_id = account_id.strip()
        if account_id:
            result[account_id] = label.strip() or account_id
    return result


@dataclass
class Settings:
    db_path: str = "admin-data/admin.db"
    host: str = "0.0.0.0"
    port: int = 3130
    retention_days: int = 180
    max_body_bytes: int = 5 * 1024 * 1024
    bootstrap_admin_token: str | None = None
    bootstrap_agent_token: str | None = None
    bootstrap_agent_account: str = "acc-01"
    accounts: dict[str, str] = field(default_factory=lambda: {"acc-01": "默认账号"})

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            db_path=_env_str("ADMIN_DB_PATH", "admin-data/admin.db"),
            host=_env_str("ADMIN_HOST", "0.0.0.0"),
            port=_env_int("ADMIN_PORT", 3130),
            retention_days=_env_int("ADMIN_RETENTION_DAYS", 180),
            max_body_bytes=_env_int("ADMIN_MAX_BODY_BYTES", 5 * 1024 * 1024),
            bootstrap_admin_token=os.environ.get("ADMIN_BOOTSTRAP_ADMIN_TOKEN") or None,
            bootstrap_agent_token=os.environ.get("ADMIN_BOOTSTRAP_AGENT_TOKEN") or None,
            bootstrap_agent_account=_env_str("ADMIN_BOOTSTRAP_AGENT_ACCOUNT", "acc-01"),
            accounts=parse_accounts(_env_str("ADMIN_ACCOUNTS", "acc-01:默认账号")),
        )
