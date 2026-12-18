from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from xhs_admin.app import create_app
from xhs_admin.config import Settings

ADMIN_TOKEN = "posts-admin-token"
AGENT_TOKEN = "posts-agent-token"


@pytest.fixture()
def client(tmp_path):
    settings = Settings(
        db_path=str(tmp_path / "admin.db"),
        accounts={"acc-01": "账号A"},
        bootstrap_admin_token=ADMIN_TOKEN,
        bootstrap_agent_token=AGENT_TOKEN,
        bootstrap_agent_account="acc-01",
    )
    app = create_app(settings)
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def admin_headers():
    return {"Authorization": f"Bearer {ADMIN_TOKEN}"}


@pytest.fixture()
def agent_headers():
    return {"Authorization": f"Bearer {AGENT_TOKEN}"}


def payload(items=None, account="acc-01"):
    items = items if items is not None else [
        {"postKey": "xhs:abc123", "noteId": "abc123", "title": "黄金行情", "authorName": "老王",
         "noteHref": "https://www.xiaohongshu.com/explore/abc123",
         "actions": {"like": True}, "doneAt": "2026-12-18T06:00:00Z"},
        {"postKey": "xhs:def456", "noteId": "def456", "title": "EA 实测", "authorName": "小李",
         "actions": {"like": True, "comment": True}, "doneAt": "2026-12-18T06:05:00Z"},
    ]
    return {"accountId": account, "items": items}


def test_interactions_require_token(client):
    assert client.post("/api/v1/posts/interactions", json=payload()).status_code == 401
    assert client.post("/api/v1/posts/check", json={"postKeys": ["xhs:abc123"]}).status_code == 401


def test_interactions_roundtrip_and_check(client, agent_headers, admin_headers):
    res = client.post("/api/v1/posts/interactions", json=payload(), headers=agent_headers)
    assert res.status_code == 200, res.text
    assert res.json()["stored"] == 2

    check = client.post(
        "/api/v1/posts/check",
        json={"accountId": "acc-01", "postKeys": ["xhs:abc123", "xhs:def456", "xhs:missing"]},
        headers=agent_headers,
    )
    assert check.status_code == 200
    done = check.json()["done"]
    assert set(done) == {"xhs:abc123", "xhs:def456"}
    assert done["xhs:def456"]["actions"] == {"like": True, "comment": True}

    listing = client.get("/api/v1/posts", headers=admin_headers).json()
    assert listing["total"] == 2
    assert listing["items"][0]["post_key"] in {"xhs:abc123", "xhs:def456"}
    assert isinstance(listing["items"][0]["actions"], dict)


def test_interactions_idempotent_and_merge_actions(client, agent_headers, admin_headers):
    client.post("/api/v1/posts/interactions", json=payload(), headers=agent_headers)
    # 同一帖子再次上报，只带新增动作：不新增行，actions 取并集
    again = payload(items=[
        {"postKey": "xhs:abc123", "actions": {"favorite": True}, "doneAt": "2026-12-18T07:00:00Z"},
    ])
    client.post("/api/v1/posts/interactions", json=again, headers=agent_headers)

    listing = client.get("/api/v1/posts", headers=admin_headers).json()
    assert listing["total"] == 2
    row = next(i for i in listing["items"] if i["post_key"] == "xhs:abc123")
    assert row["actions"] == {"like": True, "favorite": True}
    assert row["title"] == "黄金行情"  # 空标题不覆盖旧值


def test_check_is_scoped_per_account(client, agent_headers):
    client.post("/api/v1/posts/interactions", json=payload(account="acc-01"), headers=agent_headers)
    other = client.post(
        "/api/v1/posts/check",
        json={"accountId": "acc-02", "postKeys": ["xhs:abc123"]},
        headers=agent_headers,
    ).json()
    assert other["done"] == {}


def test_default_account_from_token(client, agent_headers):
    # 请求体不传 accountId 时用 token 绑定的账号
    body = payload()
    body.pop("accountId")
    assert client.post("/api/v1/posts/interactions", json=body, headers=agent_headers).status_code == 200
    check = client.post("/api/v1/posts/check", json={"postKeys": ["xhs:abc123"]}, headers=agent_headers).json()
    assert "xhs:abc123" in check["done"]


def test_delete_interaction(client, agent_headers, admin_headers):
    client.post("/api/v1/posts/interactions", json=payload(), headers=agent_headers)
    res = client.delete("/api/v1/posts/xhs:abc123?account=acc-01", headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["deleted"] == 1
    check = client.post("/api/v1/posts/check", json={"accountId": "acc-01", "postKeys": ["xhs:abc123"]}, headers=agent_headers).json()
    assert check["done"] == {}
    assert client.delete("/api/v1/posts/xhs:abc123", headers=admin_headers).status_code == 404


def test_posts_listing_requires_admin(client, agent_headers):
    assert client.get("/api/v1/posts", headers=agent_headers).status_code == 401
