"""上报数据契约：客户端（Node / 扩展）与后台共享的字段定义。

只做结构与范围校验；未知字段被忽略（pydantic 默认行为），
避免执行端新增字段时后台报错。
"""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field, field_validator

ACTION_TYPES = ("like", "favorite", "follow", "comment")
OUTCOMES = ("confirmed", "already", "unknown", "failed")
RUN_STATUSES = ("running", "finished", "stopped", "error", "aborted")
SCHEMA_VERSION = 1

_ISO_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}")


def parse_iso(value: str) -> datetime:
    """解析 ISO 时间；无时区的按 UTC 处理，统一为 UTC。"""
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    dt = datetime.fromisoformat(text)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


class ClientInfo(BaseModel):
    type: Literal["node", "extension"] = "node"
    version: str = Field(default="unknown", max_length=40)


class AccountInfo(BaseModel):
    platform: str = Field(default="xhs", max_length=40)
    accountId: str = Field(min_length=1, max_length=80)
    label: str | None = Field(default=None, max_length=120)


class DeviceInfo(BaseModel):
    name: str | None = Field(default=None, max_length=120)


class Summary(BaseModel):
    cardsScanned: int = Field(default=0, ge=0)
    cardsSkippedDuplicate: int = Field(default=0, ge=0)
    cardsSkippedExcluded: int = Field(default=0, ge=0)
    decisionsMade: int = Field(default=0, ge=0)
    actionsConfirmed: int = Field(default=0, ge=0)
    actionsUnknown: int = Field(default=0, ge=0)
    actionsFailed: int = Field(default=0, ge=0)
    draftsCreated: int = Field(default=0, ge=0)


class OutcomeCounts(BaseModel):
    confirmed: int = Field(default=0, ge=0)
    already: int = Field(default=0, ge=0)
    unknown: int = Field(default=0, ge=0)
    failed: int = Field(default=0, ge=0)


class CommentCounts(BaseModel):
    drafted: int = Field(default=0, ge=0)
    published: int = Field(default=0, ge=0)


class ActionCounts(BaseModel):
    like: OutcomeCounts = Field(default_factory=OutcomeCounts)
    favorite: OutcomeCounts = Field(default_factory=OutcomeCounts)
    follow: OutcomeCounts = Field(default_factory=OutcomeCounts)
    comment: CommentCounts = Field(default_factory=CommentCounts)


class ActionEvent(BaseModel):
    postHash: str = Field(min_length=1, max_length=200)
    action: str = Field(min_length=1, max_length=40)
    outcome: str = Field(min_length=1, max_length=40)
    createdAt: str | None = None
    failureReason: str | None = Field(default=None, max_length=2000)
    postTitle: str | None = Field(default=None, max_length=300)


class RunReport(BaseModel):
    schemaVersion: int = Field(default=SCHEMA_VERSION, ge=1)
    runId: str = Field(min_length=1, max_length=120)
    client: ClientInfo = Field(default_factory=ClientInfo)
    account: AccountInfo
    device: DeviceInfo = Field(default_factory=DeviceInfo)
    stage: int = Field(default=3, ge=0, le=9)
    status: Literal["running", "finished", "stopped", "error", "aborted"] = "finished"
    startedAt: str
    finishedAt: str | None = None
    timezone: str | None = Field(default=None, max_length=60)
    summary: Summary = Field(default_factory=Summary)
    actionCounts: ActionCounts = Field(default_factory=ActionCounts)
    actions: list[ActionEvent] = Field(default_factory=list, max_length=50_000)
    configSnapshot: dict | None = None

    @field_validator("startedAt", "finishedAt")
    @classmethod
    def _check_iso(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not _ISO_RE.match(value):
            raise ValueError("时间必须是 ISO 8601 字符串")
        try:
            parse_iso(value)
        except ValueError as err:
            raise ValueError(f"时间无法解析: {value}") from err
        return value

    @field_validator("actions")
    @classmethod
    def _check_actions(cls, actions: list[ActionEvent]) -> list[ActionEvent]:
        # 容错：坏行（缺字段/时间为 undefined）不整包拒绝，而是清洗后保留
        cleaned: list[ActionEvent] = []
        for event in actions:
            if event.createdAt is not None and not _ISO_RE.match(event.createdAt):
                event.createdAt = None
            if not event.postHash.strip() or event.postHash.strip() == "undefined":
                event.postHash = "unknown"
            cleaned.append(event)
        return cleaned
