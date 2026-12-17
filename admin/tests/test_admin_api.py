from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from xhs_admin.app import create_app
from xhs_admin.config import Settings

ADMIN_TOKEN = "test-admin-token"
AGENT_TOKEN = "test-agent-token"
AGENT_B = "test-agent-b"


@pytest.fixture()
def client(tmp_path):
    settings = Settings(
        db_path=str(tmp_path / "admin.db"),
        accounts={"acc-01": "账号A", "acc-02": "账号B"},
        bootstrap_admin_token=ADMIN_TOKEN,
        bootstrap_agent_token=AGENT_TOKEN,
        bootstrap_agent_account="acc-01",
    )
    app = create_app(settings)
    with TestClient(app) as test_client:
        test_client.app_db = app  # type: ignore[attr-defined]
        yield test_client


@pytest.fixture()
def admin_headers():
    return {"Authorization": f"Bearer {ADMIN_TOKEN}"}


def report(run_id="run-1", account="acc-01", actions=None, started=None):
    actions = actions if actions is not None else [
        {"postHash": "h1", "action": "like", "outcome": "confirmed", "createdAt": "2026-12-16T08:01:00Z"},
        {"postHash": "h2", "action": "like", "outcome": "failed", "createdAt": "2026-12-16T08:02:00Z", "failureReason": "按钮不存在"},
        {"postHash": "h3", "action": "follow", "outcome": "unknown", "createdAt": "2026-12-16T08:03:00Z"},
    ]
    return {
        "schemaVersion": 1,
        "runId": run_id,
        "client": {"type": "node", "version": "0.1.0"},
        "account": {"platform": "xhs", "accountId": account, "label": "账号A"},
        "device": {"name": "dev-1"},
        "stage": 3,
        "status": "finished",
        "startedAt": started or "2026-12-16T08:00:00Z",
        "finishedAt": "2026-12-16T08:30:00Z",
        "timezone": "Asia/Shanghai",
        "summary": {"cardsScanned": 10, "actionsConfirmed": 1, "actionsUnknown": 1, "actionsFailed": 1},
        "actionCounts": {
            "like": {"confirmed": 1, "failed": 1},
            "follow": {"unknown": 1},
        },
        "actions": actions,
        "configSnapshot": {"stage": 3, "interestTopics": ["AI 工具"]},
    }


def test_healthz(client):
    assert client.get("/healthz").json()["ok"] is True


def test_report_requires_token(client):
    res = client.post("/api/v1/reports", json=report())
    assert res.status_code == 401


def test_report_roundtrip_and_queries(client, admin_headers):
    res = client.post("/api/v1/reports", json=report(), headers={"Authorization": f"Bearer {AGENT_TOKEN}"})
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["ok"] is True and body["duplicate"] is False
    assert body["actionsStored"] == 3

    runs = client.get("/api/v1/runs", headers=admin_headers).json()
    assert runs["total"] == 1
    item = runs["items"][0]
    assert item["run_id"] == "run-1"
    assert item["account_id"] == "acc-01"
    assert item["summary"]["cardsScanned"] == 10
    assert item["actionCounts"]["like"]["failed"] == 1

    detail = client.get("/api/v1/runs/run-1", headers=admin_headers).json()
    assert len(detail["actions"]) == 3
    assert detail["actions"][1]["failure_reason"] == "按钮不存在"
    assert detail["configSnapshot"]["interestTopics"] == ["AI 工具"]

    actions = client.get("/api/v1/actions?action=like", headers=admin_headers).json()
    assert actions["total"] == 2

    overview = client.get("/api/v1/stats/overview?range=all", headers=admin_headers).json()
    assert overview["runs"] == 1
    assert overview["byAction"]["like"]["confirmed"] == 1
    assert overview["byAction"]["follow"]["unknown"] == 1


def test_report_is_idempotent(client, admin_headers):
    headers = {"Authorization": f"Bearer {AGENT_TOKEN}"}
    client.post("/api/v1/reports", json=report(), headers=headers)
    second = client.post("/api/v1/reports", json=report(), headers=headers).json()
    assert second["duplicate"] is True

    runs = client.get("/api/v1/runs", headers=admin_headers).json()
    assert runs["total"] == 1
    actions = client.get("/api/v1/actions", headers=admin_headers).json()
    assert actions["total"] == 3  # 不会重复计数

    daily = client.get("/api/v1/stats/daily?dateFrom=2026-12-01", headers=admin_headers).json()["items"]
    like_row = next(i for i in daily if i["action"] == "like")
    assert like_row["confirmed"] == 1 and like_row["failed"] == 1


def test_resubmit_with_new_actions_replaces_detail(client, admin_headers):
    headers = {"Authorization": f"Bearer {AGENT_TOKEN}"}
    client.post("/api/v1/reports", json=report(), headers=headers)
    updated = report(actions=[
        {"postHash": "h1", "action": "like", "outcome": "confirmed", "createdAt": "2026-12-16T08:01:00Z"},
        {"postHash": "h2", "action": "favorite", "outcome": "already", "createdAt": "2026-12-16T08:02:00Z"},
    ])
    client.post("/api/v1/reports", json=updated, headers=headers)

    actions = client.get("/api/v1/actions", headers=admin_headers).json()
    assert actions["total"] == 2
    daily = client.get("/api/v1/stats/daily?dateFrom=2026-12-01", headers=admin_headers).json()["items"]
    like_row = next(i for i in daily if i["action"] == "like")
    assert like_row["confirmed"] == 1 and like_row["failed"] == 0
    fav_row = next(i for i in daily if i["action"] == "favorite")
    assert fav_row["already"] == 1


def test_shared_agent_token_can_report_any_account(client, admin_headers):
    # 扩展端使用共享上报 token（不绑定账号），可上报任意账号的数据
    res = client.post(
        "/api/v1/reports",
        json=report(account="acc-02"),
        headers={"Authorization": f"Bearer {AGENT_TOKEN}"},
    )
    assert res.status_code == 200, res.text
    runs = client.get("/api/v1/runs?account=acc-02", headers=admin_headers).json()
    assert runs["total"] >= 1


def test_report_validation(client):
    headers = {"Authorization": f"Bearer {AGENT_TOKEN}"}
    bad = report()
    bad["runId"] = ""
    assert client.post("/api/v1/reports", json=bad, headers=headers).status_code == 422

    bad_time = report()
    bad_time["startedAt"] = "昨天"
    assert client.post("/api/v1/reports", json=bad_time, headers=headers).status_code == 422


def test_report_tolerates_bad_action_rows(client, admin_headers):
    headers = {"Authorization": f"Bearer {AGENT_TOKEN}"}
    dirty = report(run_id="run-dirty", actions=[
        {"postHash": "h1", "action": "like", "outcome": "confirmed", "createdAt": "undefined"},
        {"postHash": "undefined", "action": "favorite", "outcome": "already", "createdAt": None},
        {"postHash": "h3", "action": "follow", "outcome": "confirmed", "createdAt": "2026-12-16T08:03:00Z"},
    ])
    res = client.post("/api/v1/reports", json=dirty, headers=headers)
    assert res.status_code == 200, res.text

    detail = client.get("/api/v1/actions?runId=run-dirty", headers=admin_headers).json()
    events = detail["items"] if isinstance(detail, dict) else detail
    assert len(events) == 3
    hashes = [e["post_hash"] for e in events]
    assert "undefined" not in hashes
    assert "unknown" in hashes


def test_create_account(client, admin_headers):
    res = client.post("/api/v1/accounts", json={"id": "acc-03", "label": "账号C"}, headers=admin_headers)
    assert res.status_code == 200, res.text
    items = client.get("/api/v1/accounts", headers=admin_headers).json()["items"]
    assert {"id": "acc-03", "label": "账号C"}.items() <= next(a for a in items if a["id"] == "acc-03").items()

    # 缺 ID 拒绝；上报 token 无权新增
    assert client.post("/api/v1/accounts", json={"label": "无 ID"}, headers=admin_headers).status_code == 422
    agent = {"Authorization": f"Bearer {AGENT_TOKEN}"}
    assert client.post("/api/v1/accounts", json={"id": "acc-04"}, headers=agent).status_code == 401


def test_admin_token_cannot_report(client, admin_headers):
    res = client.post("/api/v1/reports", json=report(), headers=admin_headers)
    assert res.status_code == 401


def test_agent_token_cannot_query(client):
    res = client.get("/api/v1/runs", headers={"Authorization": f"Bearer {AGENT_TOKEN}"})
    assert res.status_code == 401


def test_filters_and_pagination(client, admin_headers):
    headers = {"Authorization": f"Bearer {AGENT_TOKEN}"}
    for i in range(5):
        started = f"2026-12-1{i}T08:00:00Z"
        client.post("/api/v1/reports", json=report(run_id=f"run-{i}", started=started), headers=headers)

    page = client.get("/api/v1/runs?page=2&pageSize=2", headers=admin_headers).json()
    assert page["total"] == 5 and len(page["items"]) == 2

    filtered = client.get(
        "/api/v1/runs?dateFrom=2026-12-12T00:00:00Z&dateTo=2026-12-14T23:59:59Z", headers=admin_headers
    ).json()
    assert filtered["total"] == 3

    by_status = client.get("/api/v1/runs?status=error", headers=admin_headers).json()
    assert by_status["total"] == 0


def test_csv_export(client, admin_headers):
    client.post("/api/v1/reports", json=report(), headers={"Authorization": f"Bearer {AGENT_TOKEN}"})
    res = client.get("/api/v1/export.csv", headers=admin_headers)
    assert res.status_code == 200
    lines = res.text.strip().splitlines()
    assert lines[0].startswith("created_at,account_id,action")
    assert len(lines) == 4


def test_login_flow_sets_cookie(client):
    res = client.post("/login", data={"token": ADMIN_TOKEN}, follow_redirects=False)
    assert res.status_code == 303
    assert "xhs_admin_session" in res.cookies or "set-cookie" in res.headers
    # 明文 HTTP 下不能带 Secure，否则浏览器丢弃 cookie 导致登录不上
    assert "secure" not in res.headers.get("set-cookie", "").lower()
    page = client.get("/")
    assert page.status_code == 200
    assert "互动数据管理后台" in page.text


def test_login_over_https_marks_cookie_secure(client):
    res = client.post(
        "/login",
        data={"token": ADMIN_TOKEN},
        headers={"X-Forwarded-Proto": "https"},
        follow_redirects=False,
    )
    assert "secure" in res.headers.get("set-cookie", "").lower()


def test_login_rejects_agent_token(client):
    res = client.post("/login", data={"token": AGENT_TOKEN}, follow_redirects=False)
    assert res.headers["location"].endswith("/login?error=1")


def test_index_redirects_without_session(client):
    res = client.get("/", follow_redirects=False)
    assert res.status_code in (302, 307)
    assert res.headers["location"] == "/login"
