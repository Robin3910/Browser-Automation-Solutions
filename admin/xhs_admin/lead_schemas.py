"""线索上报契约（与互动任务的 RunReport 分开）。"""

from __future__ import annotations

from pydantic import BaseModel, Field

LEAD_SCHEMA_VERSION = 1
LEAD_DECISIONS = ("target", "maybe", "reject")
LEAD_STATUSES = ("new", "qualified", "maybe", "rejected", "followed")


class LeadAccount(BaseModel):
    platform: str = Field(default="xhs", max_length=40)
    accountId: str = Field(min_length=1, max_length=80)
    label: str | None = Field(default=None, max_length=120)


class LeadRecordIn(BaseModel):
    key: str = Field(min_length=1, max_length=200)
    platformUserId: str = Field(min_length=1, max_length=120)
    nickname: str = Field(default="", max_length=200)
    profileHref: str = Field(default="", max_length=600)
    avatarUrl: str | None = Field(default=None, max_length=1000)
    bio: str = Field(default="", max_length=4000)
    ipLocation: str = Field(default="", max_length=120)
    followers: int | None = None
    following: int | None = None
    likesAndCollects: int | None = None
    customerType: str = Field(default="unknown", max_length=40)
    isIb: bool = False
    ageBand: str = Field(default="unknown", max_length=20)
    genderBand: str = Field(default="unknown", max_length=20)
    score: int = Field(default=0, ge=0, le=100)
    decision: str = Field(default="reject", max_length=20)
    reasons: list[str] = Field(default_factory=list)
    sourcePostHref: str | None = Field(default=None, max_length=600)
    sourceCommentSnippet: str = Field(default="", max_length=2000)
    followed: bool = False
    likedCount: int = Field(default=0, ge=0)
    status: str = Field(default="new", max_length=20)
    createdAt: str | None = None
    updatedAt: str | None = None


class LeadInteractionIn(BaseModel):
    leadKey: str = Field(min_length=1, max_length=200)
    platformUserId: str = Field(default="", max_length=120)
    action: str = Field(min_length=1, max_length=20)
    outcome: str = Field(min_length=1, max_length=20)
    targetHash: str = Field(default="", max_length=300)
    createdAt: str | None = None


class LeadSummary(BaseModel):
    runId: str = Field(default="", max_length=120)
    commentsScanned: int = Field(default=0, ge=0)
    profilesOpened: int = Field(default=0, ge=0)
    targets: int = Field(default=0, ge=0)
    maybe: int = Field(default=0, ge=0)
    rejected: int = Field(default=0, ge=0)
    followed: int = Field(default=0, ge=0)
    liked: int = Field(default=0, ge=0)
    startedAt: str | None = None
    finishedAt: str | None = None


class LeadReport(BaseModel):
    schemaVersion: int = Field(default=LEAD_SCHEMA_VERSION, ge=1)
    runId: str = Field(min_length=1, max_length=120)
    client: dict = Field(default_factory=dict)
    account: LeadAccount
    device: dict = Field(default_factory=dict)
    startedAt: str
    finishedAt: str | None = None
    timezone: str | None = Field(default=None, max_length=60)
    summary: LeadSummary = Field(default_factory=LeadSummary)
    leads: list[LeadRecordIn] = Field(default_factory=list, max_length=20_000)
    interactions: list[LeadInteractionIn] = Field(default_factory=list, max_length=50_000)
