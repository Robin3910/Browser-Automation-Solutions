"""帖子互动记录上报契约（跨任务去重）。"""

from __future__ import annotations

from pydantic import BaseModel, Field

POST_INTERACTION_SCHEMA_VERSION = 1


class PostInteractionIn(BaseModel):
    postKey: str = Field(min_length=1, max_length=300)
    noteId: str | None = Field(default=None, max_length=120)
    title: str = Field(default="", max_length=400)
    authorName: str = Field(default="", max_length=200)
    noteHref: str | None = Field(default=None, max_length=600)
    # {"like": true, "favorite": true, ...}
    actions: dict[str, bool] = Field(default_factory=dict)
    doneAt: str | None = None


class PostInteractionReport(BaseModel):
    schemaVersion: int = Field(default=POST_INTERACTION_SCHEMA_VERSION, ge=1)
    accountId: str | None = Field(default=None, max_length=80)
    items: list[PostInteractionIn] = Field(default_factory=list, max_length=5_000)


class PostCheckRequest(BaseModel):
    # 只查当前账号，避免泄露其他账号的互动情况
    accountId: str | None = Field(default=None, max_length=80)
    postKeys: list[str] = Field(default_factory=list, max_length=5_000)
