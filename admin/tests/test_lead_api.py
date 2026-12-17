from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from xhs_admin.app import create_app
from xhs_admin.config import Settings

ADMIN_TOKEN = "lead-admin-token"
AGENT_TOKEN = "lead-agent-token"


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


def lead_report(run_id="lead-run-1", account="acc-01", leads=None, interactions=None):
    leads = leads if leads is not None else [
        {
            "key": f"{account}:u1", "platformUserId": "u1", "nickname": "交易老王",
            "profileHref": "https://www.xiaohongshu.com/user/profile/u1",
            "bio": "做黄金外汇，晒单", "ipLocation": "上海",
            "followers": 120, "following": 30, "likesAndCollects": 500,
            "customerType": "retail_trader", "isIb": False, "ageBand": "30-39",
            "genderBand": "male", "score": 85, "decision": "target",
            "reasons": ["晒单", "EA"], "sourceCommentSnippet": "这个EA好用吗",
            "followed": True, "likedCount": 2, "status": "followed",
            "createdAt": "2026-12-17T04:00:00Z", "updatedAt": "2026-12-17T04:10:00Z",
        },
        {
            "key": f"{account}:u2", "platformUserId": "u2", "nickname": "外汇招商",
            "profileHref": "https://www.xiaohongshu.com/user/profile/u2",
            "bio": "IB 返佣 开户", "decision": "reject", "isIb": True, "score": 0,
            "customerType": "ib_agent", "status": "rejected",
            "createdAt": "2026-12-17T04:00:00Z", "updatedAt": "2026-12-17T04:10:00Z",
        },
    ]
    interactions = interactions if interactions is not None else [
        {"leadKey": f"{account}:u1", "platformUserId": "u1", "action": "follow",
         "outcome": "confirmed", "targetHash": "profile:u1", "createdAt": "2026-12-17T04:05:00Z"},
        {"leadKey": f"{account}:u1", "platformUserId": "u1", "action": "like",
         "outcome": "confirmed", "targetHash": "post:u1:0", "createdAt": "2026-12-17T04:06:00Z"},
    ]
    return {
        "schemaVersion": 1,
        "runId": run_id,
        "client": {"type": "extension", "version": "0.1.0"},
        "account": {"platform": "xhs", "accountId": account, "label": "账号A"},
        "device": {"name": "本机"},
        "startedAt": "2026-12-17T04:00:00Z",
        "finishedAt": "2026-12-17T04:30:00Z",
        "timezone": "Asia/Shanghai",
        "summary": {"runId": run_id, "commentsScanned": 40, "profilesOpened": 12,
                    "targets": 1, "maybe": 3, "rejected": 8, "followed": 1, "liked": 2},
        "leads": leads,
        "interactions": interactions,
    }


def test_lead_report_requires_token(client):
    assert client.post("/api/v1/leads/reports", json=lead_report()).status_code == 401


def test_lead_report_roundtrip(client, agent_headers, admin_headers):
    res = client.post("/api/v1/leads/reports", json=lead_report(), headers=agent_headers)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["ok"] is True
    assert body["leadsStored"] == 2
    assert body["interactionsStored"] == 2

    listing = client.get("/api/v1/leads", headers=admin_headers).json()
    assert listing["total"] == 2
    target = next(i for i in listing["items"] if i["platform_user_id"] == "u1")
    assert target["decision"] == "target"
    assert target["followed"] is True
    assert target["reasons"] == ["晒单", "EA"]

    # 已关注筛选
    followed = client.get("/api/v1/leads?followed=yes", headers=admin_headers).json()
    assert followed["total"] == 1

    # 判定筛选
    rejected = client.get("/api/v1/leads?decision=reject", headers=admin_headers).json()
    assert rejected["items"][0]["is_ib"] is True

    detail = client.get(f"/api/v1/leads/{target['id']}", headers=admin_headers).json()
    assert len(detail["interactions"]) == 2

    stats = client.get("/api/v1/leads/stats", headers=admin_headers).json()
    assert stats["targets"] == 1
    assert stats["ib"] == 1


def test_lead_report_idempotent(client, agent_headers, admin_headers):
    for _ in range(2):
        res = client.post("/api/v1/leads/reports", json=lead_report(), headers=agent_headers)
        assert res.status_code == 200
    listing = client.get("/api/v1/leads", headers=admin_headers).json()
    assert listing["total"] == 2
    detail = client.get(f"/api/v1/leads/{listing['items'][0]['id']}", headers=admin_headers).json()
    assert len(detail["interactions"]) == 2  # 不重复计数


def test_lead_shared_token_can_report_any_account(client, agent_headers, admin_headers):
    # 共享上报 token 不绑定账号：可上报其他账号的线索数据
    payload = lead_report(account="acc-02")
    res = client.post("/api/v1/leads/reports", json=payload, headers=agent_headers)
    assert res.status_code == 200, res.text
    listing = client.get("/api/v1/leads?account=acc-02", headers=admin_headers).json()
    assert listing["total"] >= 1


def test_lead_update_status_and_note(client, agent_headers, admin_headers):
    client.post("/api/v1/leads/reports", json=lead_report(), headers=agent_headers)
    lead_id = client.get("/api/v1/leads", headers=admin_headers).json()["items"][0]["id"]
    res = client.patch(f"/api/v1/leads/{lead_id}", json={"status": "replied", "note": "已回复"}, headers=admin_headers)
    assert res.status_code == 200
    detail = client.get(f"/api/v1/leads/{lead_id}", headers=admin_headers).json()
    assert detail["status"] == "replied"
    assert any("已回复" in reason for reason in detail["reasons"])

    bad = client.patch(f"/api/v1/leads/{lead_id}", json={"status": "nonsense"}, headers=admin_headers)
    assert bad.status_code == 400


def test_lead_export_csv(client, agent_headers, admin_headers):
    client.post("/api/v1/leads/reports", json=lead_report(), headers=agent_headers)
    res = client.get("/api/v1/leads/export.csv", headers=admin_headers)
    assert res.status_code == 200
    assert "交易老王" in res.text
    assert res.text.splitlines()[0].startswith("nickname,platform_user_id")
