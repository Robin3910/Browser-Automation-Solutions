"""FastAPI 应用：上报接口、查询接口与管理页面。"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from pydantic import ValidationError

from . import __version__
from .config import Settings
from .db import Database, hash_token
from .schemas import RunReport, utc_now_iso
from .lead_schemas import LeadReport
from .post_schemas import PostCheckRequest, PostInteractionReport

COOKIE_NAME = "xhs_admin_session"
STATIC_DIR = Path(__file__).parent / "static"


def _range_start(range_value: str) -> str | None:
    now = datetime.now(timezone.utc)
    mapping = {
        "today": now.replace(hour=0, minute=0, second=0, microsecond=0),
        "7d": now - timedelta(days=7),
        "30d": now - timedelta(days=30),
        "all": None,
    }
    start = mapping.get(range_value, mapping["7d"])
    return start.isoformat() if start else None


class BearerAuth:
    """解析 Bearer token 或管理页 cookie，校验角色。"""

    def __init__(self, db: Database) -> None:
        self.db = db

    def _row(self, request: Request):
        header = request.headers.get("authorization", "")
        token: str | None = None
        if header.lower().startswith("bearer "):
            token = header[7:].strip()
        if not token:
            cookie = request.cookies.get(COOKIE_NAME)
            if cookie:
                return self.db.conn.execute(
                    "SELECT * FROM api_token WHERE token_hash = ? AND role = 'admin' AND revoked_at IS NULL",
                    (cookie,),
                ).fetchone()
            return None
        return self.db.find_token(token)

    def agent(self, request: Request):
        row = self._row(request)
        if row is None or row["role"] != "agent":
            raise HTTPException(status_code=401, detail="无效的上报 token")
        return row

    def admin(self, request: Request):
        row = self._row(request)
        if row is None or row["role"] != "admin":
            raise HTTPException(status_code=401, detail="需要管理员权限")
        return row

    def any_role(self, request: Request):
        row = self._row(request)
        if row is None:
            raise HTTPException(status_code=401, detail="无效的 token")
        return row


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    db = Database(settings.db_path)
    auth = BearerAuth(db)

    # 初始化账号与引导 token（只在不存在时创建）
    for account_id, label in settings.accounts.items():
        db.ensure_account(account_id, label)
    if settings.bootstrap_admin_token:
        db.create_token(settings.bootstrap_admin_token, "admin", None, "bootstrap-admin")
    if settings.bootstrap_agent_token:
        # 确保绑定的账号存在，否则外键失败
        db.ensure_account(
            settings.bootstrap_agent_account,
            settings.accounts.get(settings.bootstrap_agent_account, settings.bootstrap_agent_account),
        )
        db.create_token(
            settings.bootstrap_agent_token, "agent", settings.bootstrap_agent_account, "bootstrap-agent"
        )

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        yield
        db.close()

    app = FastAPI(
        title="xhs-admin",
        version=__version__,
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def limit_body(request: Request, call_next):
        length = request.headers.get("content-length")
        if length and int(length) > settings.max_body_bytes:
            return JSONResponse({"detail": "请求体过大"}, status_code=413)
        return await call_next(request)

    @app.get("/healthz")
    def healthz():
        return {"ok": True, "version": __version__}

    # ---------- 上报 ----------

    @app.post("/api/v1/reports")
    async def post_report(request: Request, token=Depends(auth.agent)):
        raw = await request.body()
        try:
            report = RunReport.model_validate_json(raw)
        except ValidationError as err:
            raise HTTPException(
                status_code=422, detail=err.errors(include_url=False, include_context=False)
            ) from err
        result = db.record_report(report, payload_size=len(raw))
        return result

    @app.get("/api/v1/me")
    def me(token=Depends(auth.any_role)):
        return {"role": token["role"], "accountId": token["account_id"], "label": token["label"]}

    # ---------- 线索上报 ----------

    @app.post("/api/v1/leads/reports")
    async def post_lead_report(request: Request, token=Depends(auth.agent)):
        raw = await request.body()
        try:
            report = LeadReport.model_validate_json(raw)
        except ValidationError as err:
            raise HTTPException(
                status_code=422, detail=err.errors(include_url=False, include_context=False)
            ) from err
        return db.record_lead_report(report, payload_size=len(raw))

    # ---------- 帖子互动记录（跨任务去重） ----------

    @app.post("/api/v1/posts/interactions")
    async def post_interactions(request: Request, token=Depends(auth.agent)):
        raw = await request.body()
        try:
            report = PostInteractionReport.model_validate_json(raw)
        except ValidationError as err:
            raise HTTPException(
                status_code=422, detail=err.errors(include_url=False, include_context=False)
            ) from err
        # 上报 token 不绑定账号：优先请求体里的 accountId（扩展按当前账号上报）
        account_id = report.accountId or token["account_id"]
        if not account_id:
            raise HTTPException(status_code=422, detail="缺少 accountId")
        return db.record_post_interactions(account_id, report.items, payload_size=len(raw))

    @app.post("/api/v1/posts/check")
    async def check_posts(request: Request, token=Depends(auth.agent)):
        try:
            body = PostCheckRequest.model_validate(await request.json())
        except ValidationError as err:
            raise HTTPException(
                status_code=422, detail=err.errors(include_url=False, include_context=False)
            ) from err
        account_id = body.accountId or token["account_id"]
        if not account_id:
            raise HTTPException(status_code=422, detail="缺少 accountId")
        return db.check_post_interactions(account_id, body.postKeys)

    @app.get("/api/v1/posts")
    def list_posts(
        account: str | None = None,
        q: str | None = None,
        dateFrom: str | None = None,
        dateTo: str | None = None,
        page: int = 1,
        pageSize: int = Query(default=50, ge=1, le=200),
        _=Depends(auth.admin),
    ):
        return db.list_post_interactions(
            account=account, q=q, date_from=dateFrom, date_to=dateTo, page=page, page_size=pageSize
        )

    @app.delete("/api/v1/posts/{post_key}")
    def delete_post(post_key: str, account: str | None = None, _=Depends(auth.admin)):
        deleted = db.delete_post_interaction(post_key, account_id=account)
        if not deleted:
            raise HTTPException(status_code=404, detail="互动记录不存在")
        return {"ok": True, "deleted": deleted}

    # ---------- 查询 ----------

    @app.get("/api/v1/runs")
    def runs(
        account: str | None = None,
        status: str | None = None,
        dateFrom: str | None = None,
        dateTo: str | None = None,
        page: int = 1,
        pageSize: int = Query(default=20, ge=1, le=200),
        _=Depends(auth.admin),
    ):
        return db.list_runs(
            account=account, status=status, date_from=dateFrom, date_to=dateTo, page=page, page_size=pageSize
        )

    @app.get("/api/v1/runs/{run_id}")
    def run_detail(run_id: str, _=Depends(auth.admin)):
        item = db.get_run(run_id)
        if item is None:
            raise HTTPException(status_code=404, detail="运行记录不存在")
        return item

    @app.get("/api/v1/actions")
    def actions(
        account: str | None = None,
        action: str | None = None,
        outcome: str | None = None,
        dateFrom: str | None = None,
        dateTo: str | None = None,
        page: int = 1,
        pageSize: int = Query(default=50, ge=1, le=500),
        _=Depends(auth.admin),
    ):
        return db.list_actions(
            account=account,
            action=action,
            outcome=outcome,
            date_from=dateFrom,
            date_to=dateTo,
            page=page,
            page_size=pageSize,
        )

    @app.get("/api/v1/stats/overview")
    def overview(range: str = "7d", account: str | None = None, _=Depends(auth.admin)):
        return db.stats_overview(account=account, date_from=_range_start(range))

    @app.get("/api/v1/stats/daily")
    def daily(
        account: str | None = None,
        dateFrom: str | None = None,
        dateTo: str | None = None,
        _=Depends(auth.admin),
    ):
        if dateFrom is None:
            dateFrom = _range_start("30d")
        return {"items": db.stats_daily(account=account, date_from=dateFrom, date_to=dateTo)}

    @app.get("/api/v1/accounts")
    def accounts(token=Depends(auth.any_role)):
        return {"items": db.list_accounts()}

    @app.post("/api/v1/accounts")
    async def create_account(request: Request, _=Depends(auth.admin)):
        body = await request.json()
        if not isinstance(body, dict):
            raise HTTPException(status_code=422, detail="请求体必须是 JSON 对象")
        account_id = str(body.get("id", "")).strip()
        label = str(body.get("label", "")).strip() or account_id
        if not account_id or len(account_id) > 80:
            raise HTTPException(status_code=422, detail="账号 ID 必填且不超过 80 字符")
        if len(label) > 120:
            raise HTTPException(status_code=422, detail="账号名称不超过 120 字符")
        db.ensure_account(account_id, label)
        return {"ok": True, "id": account_id, "label": label}

    @app.get("/api/v1/export.csv")
    def export_csv(
        account: str | None = None,
        dateFrom: str | None = None,
        dateTo: str | None = None,
        _=Depends(auth.admin),
    ):
        data = db.list_actions(
            account=account, date_from=dateFrom, date_to=dateTo, page=1, page_size=500
        )
        lines = ["created_at,account_id,action,outcome,post_hash,failure_reason"]
        for item in data["items"]:
            reason = (item.get("failure_reason") or "").replace(",", "；")
            lines.append(
                f"{item['created_at']},{item['account_id']},{item['action']},{item['outcome']},"
                f"{item['post_hash']},{reason}"
            )
        return Response(
            "\n".join(lines),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": "attachment; filename=actions.csv"},
        )

    # ---------- 线索查询 ----------

    @app.get("/api/v1/leads")
    def leads(
        decision: str | None = None,
        status: str | None = None,
        account: str | None = None,
        followed: str | None = None,
        q: str | None = None,
        dateFrom: str | None = None,
        dateTo: str | None = None,
        page: int = 1,
        pageSize: int = Query(default=50, ge=1, le=200),
        _=Depends(auth.admin),
    ):
        return db.list_leads(
            decision=decision, status=status, account=account, followed=followed, q=q,
            date_from=dateFrom, date_to=dateTo, page=page, page_size=pageSize,
        )

    @app.get("/api/v1/leads/stats")
    def lead_stats(_=Depends(auth.admin)):
        return db.lead_stats()

    @app.get("/api/v1/leads/export.csv")
    def leads_export(
        decision: str | None = None,
        followed: str | None = None,
        _=Depends(auth.admin),
    ):
        data = db.list_leads(decision=decision, followed=followed, page=1, page_size=200)
        lines = ["nickname,platform_user_id,decision,score,is_ib,customer_type,age_band,gender_band,followed,liked_count,status,profile_href,last_seen_at"]
        for item in data["items"]:
            safe = lambda v: str(v if v is not None else "").replace(",", "；").replace("\n", " ")
            lines.append(",".join([
                safe(item["nickname"]), safe(item["platform_user_id"]), safe(item["decision"]),
                safe(item["score"]), safe(item["is_ib"]), safe(item["customer_type"]),
                safe(item["age_band"]), safe(item["gender_band"]), safe(item["followed"]),
                safe(item["liked_count"]), safe(item["status"]), safe(item["profile_href"]),
                safe(item["last_seen_at"]),
            ]))
        return Response(
            "\n".join(lines),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": "attachment; filename=leads.csv"},
        )

    @app.get("/api/v1/leads/{lead_id}")
    def lead_detail(lead_id: int, _=Depends(auth.admin)):
        item = db.get_lead(lead_id)
        if item is None:
            raise HTTPException(status_code=404, detail="线索不存在")
        return item

    @app.patch("/api/v1/leads/{lead_id}")
    async def lead_update(lead_id: int, request: Request, _=Depends(auth.admin)):
        body = await request.json()
        status = body.get("status") if isinstance(body, dict) else None
        note = body.get("note") if isinstance(body, dict) else None
        if not db.update_lead(lead_id, status=status, note=note):
            raise HTTPException(status_code=400, detail="没有可更新的字段或状态不合法")
        return {"ok": True}

    # ---------- 管理页面 ----------
    @app.get("/", response_class=HTMLResponse)
    def index(request: Request):
        if db.conn.execute(
            "SELECT 1 FROM api_token WHERE token_hash = ? AND role='admin' AND revoked_at IS NULL",
            (request.cookies.get(COOKIE_NAME) or "",),
        ).fetchone() is None:
            return RedirectResponse("/login")
        return (STATIC_DIR / "index.html").read_text(encoding="utf-8")

    @app.get("/login", response_class=HTMLResponse)
    def login_page():
        return (STATIC_DIR / "login.html").read_text(encoding="utf-8")

    @app.post("/login")
    async def login(request: Request):
        form = await request.form()
        token = str(form.get("token", "")).strip()
        row = db.find_token(token) if token else None
        if row is None or row["role"] != "admin":
            return RedirectResponse("/login?error=1", status_code=303)
        response = RedirectResponse("/", status_code=303)
        # Secure 标记只在 HTTPS 下加：http 页面浏览器会丢弃 Secure cookie，导致登录不上。
        # 判断依据是请求协议（反向代理后看 X-Forwarded-Proto），上 https 后自动生效。
        forwarded_proto = request.headers.get("x-forwarded-proto", "")
        is_https = forwarded_proto == "https" or request.url.scheme == "https"
        response.set_cookie(
            COOKIE_NAME,
            hash_token(token),
            httponly=True,
            samesite="strict",
            secure=is_https,
            max_age=7 * 24 * 3600,
        )
        return response

    @app.get("/logout")
    def logout():
        response = RedirectResponse("/login", status_code=303)
        response.delete_cookie(COOKIE_NAME)
        return response

    @app.post("/api/v1/maintenance/prune")
    def prune(_=Depends(auth.admin)):
        return db.prune(settings.retention_days)

    @app.get("/api/v1/maintenance/info")
    def maintenance_info(_=Depends(auth.admin)):
        return {
            "now": utc_now_iso(),
            "retentionDays": settings.retention_days,
            "dbPath": settings.db_path,
        }

    return app
