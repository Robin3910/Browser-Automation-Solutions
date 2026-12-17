# 数据管理后台：设计文档

## 意图

执行端（Node Playwright 版 / 浏览器扩展版）每完成一次任务，就把本次「刷」的数据上报到管理后台；后台写库留存，并提供一个网页界面查看历史数据。

部署形态：公网 VPS，服务端用 Python 实现；多账号；记录帖子级明细。

## 总体架构

```
┌─ 执行端（可多台/多开窗口） ─────────────────────┐
│ Node Playwright 版       扩展版（MV3）          │
│ 本地 SQLite 审计库       本地 IndexedDB 审计库   │
│        └──── Reporter（组装 + outbox 重试）─────┘
└───────────────────────┬────────────────────────
                        │ HTTPS/JSON + Bearer Token
                        ▼
┌─ 管理后台（admin/，Python + FastAPI） ──────────┐
│ POST /api/v1/reports   → 校验 → 幂等去重 → 写库 │
│ GET  /api/v1/runs ...  → 列表/详情/汇总/趋势     │
│ GET  /                 → 管理页面               │
└───────────────────────┬────────────────────────
                        ▼
               SQLite（WAL，可平滑换 Postgres）
```

- 执行端只负责「上报」，不直接连后台数据库。
- 传输：JSON over HTTP，一次任务一条 `POST /api/v1/reports`（明细随包批量发送）。
- 后台与现有本地控制台（3123 端口）分离，默认 3130 端口。

## 上报数据契约（schemaVersion 1）

```json
{
  "schemaVersion": 1,
  "runId": "run-1765890000000",
  "client": { "type": "node", "version": "0.1.0" },
  "account": { "platform": "xhs", "accountId": "acc-01", "label": "账号A" },
  "device": { "name": "本机-比特浏览器窗口1" },
  "stage": 3,
  "status": "finished",
  "startedAt": "2026-12-16T08:00:00.000Z",
  "finishedAt": "2026-12-16T09:12:33.000Z",
  "timezone": "Asia/Shanghai",
  "summary": {
    "cardsScanned": 42, "cardsSkippedDuplicate": 12,
    "decisionsMade": 30, "actionsConfirmed": 18,
    "actionsUnknown": 1, "actionsFailed": 2, "draftsCreated": 4
  },
  "actionCounts": {
    "like":     { "confirmed": 8, "already": 1, "unknown": 0, "failed": 1 },
    "favorite": { "confirmed": 5, "already": 0, "unknown": 1, "failed": 0 },
    "follow":   { "confirmed": 5, "already": 0, "unknown": 0, "failed": 1 },
    "comment":  { "drafted": 4, "published": 0 }
  },
  "actions": [
    { "postHash": "abc123", "action": "like", "outcome": "confirmed",
      "createdAt": "2026-12-16T08:15:02.000Z", "failureReason": null }
  ],
  "configSnapshot": { "stage": 3, "interestTopics": ["AI 工具"] }
}
```

设计要点：

- `runId` 全局唯一，是幂等键；同一 `runId` 重复上报 = 整体 upsert，明细按 `(run_id, seq)` 去重。
- 时间统一 UTC ISO 字符串；后台按 `timezone` 或浏览器本地时间展示。
- `actionCounts` 由执行端给出；后台另外从明细重算，二者不一致时以明细为准并记入核对字段。
- `confirmed`（确认成功）、`already`（本来已点过）、`unknown`（结果不可判定）、`failed`（失败）分开统计，`unknown` 不算成功。
- `configSnapshot` 必须白名单化，`ai.apiKey` 等敏感字段禁止出网；后台对未知字段直接忽略。

## API 设计

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/v1/reports` | Bearer | 上报一次任务结果（幂等） |
| GET | `/healthz` | 无 | 健康检查 |
| GET | `/api/v1/me` | Bearer | 当前 token 对应的账号信息 |
| GET | `/api/v1/runs?from=&to=&account=&status=&page=&pageSize=` | 管理 | 运行记录分页列表 |
| GET | `/api/v1/runs/:runId` | 管理 | 单次运行详情（含明细） |
| GET | `/api/v1/stats/overview?range=today\|7d\|30d\|all&account=` | 管理 | 总览卡片 |
| GET | `/api/v1/stats/daily?from=&to=&account=` | 管理 | 按天 × 动作汇总（趋势图） |
| GET | `/api/v1/accounts` | 管理 | 账号列表与最近活跃时间 |
| GET | `/api/v1/export.csv?...` | 管理 | CSV 导出对账 |

鉴权分两类 token：

- **上报 token（agent）**：每个执行端/账号一个，绑定了 `accountId`，只能调用上报接口。
- **管理 token（admin）**：用于网页与查询接口；网页通过登录页换取会话 cookie。

Token 在数据库只存 SHA-256 哈希；明文只在创建时输出一次。

## 数据库设计

SQLite（WAL），表结构：

| 表 | 关键字段 | 说明 |
|---|---|---|
| `account` | id, platform, label, created_at | 账号维度 |
| `device` | id, account_id, name, last_seen_at | 执行机器/浏览器窗口 |
| `api_token` | id, token_hash, role(agent/admin), account_id, label, revoked_at | 鉴权 |
| `run` | run_id (PK), account_id, device_id, stage, status, started_at, finished_at, received_at, summary_json, action_counts_json, config_json, client_type, client_version, schema_version, actions_reported | 一次任务一行 |
| `action_event` | id, run_id, seq, account_id, post_hash, action, outcome, failure_reason, created_at；UNIQUE(run_id, seq) | 帖子级明细 |
| `daily_stat` | account_id, date, action, confirmed, already, unknown, failed；PK(account_id, date, action) | 预聚合 |
| `ingest_log` | id, run_id, received_at, payload_size, result | 排查上报问题 |

索引：`run(account_id, started_at)`、`action_event(run_id)`、`action_event(account_id, created_at)`、`daily_stat(account_id, date)`。

- 写入在同一事务内完成：`run` upsert + 明细插入 + `daily_stat` 增量更新。
- `daily_stat` 提供按 run 重算的维护函数，防止统计漂移。
- 数据保留：`run` 长期保留，`action_event` 默认 180 天（`ADMIN_RETENTION_DAYS` 可配置），`ingest_log` 30 天。
- 迁移到 Postgres：表结构一一对应，仅需替换连接层与占位符。

## 管理页面

1. **总览**：今日/近 7 天点赞、收藏、关注、评论数；成功率；最近运行；按账号的当日配额使用。
2. **趋势**：按天 × 动作的折线/柱状图（近 30 天）。
3. **运行记录**：筛选（时间范围、账号、状态），点击进入详情：汇总、失败原因、配置快照。
4. **明细**：帖子级动作记录，可按动作/结果筛选。
5. **账号**：每个账号的最近活跃与累计总量。

页面为服务端直接渲染的单页 HTML + 原生 JS（Chart 用内联 SVG/canvas 绘制，避免外网依赖）。

## 部署（VPS）

- Docker Compose：`admin`（uvicorn）+ 可选 `postgres`；Caddy 反向代理自动 HTTPS。
- 环境变量：

| 变量 | 说明 |
|---|---|
| `ADMIN_DB_PATH` | SQLite 文件路径（默认 `admin-data/admin.db`） |
| `ADMIN_PORT` / `ADMIN_HOST` | 监听地址（默认 0.0.0.0:3130） |
| `ADMIN_BOOTSTRAP_ADMIN_TOKEN` | 首次启动时创建的管理 token 明文（仅用于初始化） |
| `ADMIN_BOOTSTRAP_AGENT_TOKEN` | 首次启动时创建的上报 token 明文（可选） |
| `ADMIN_ACCOUNTS` | 初始账号列表，如 `acc-01:账号A,acc-02:账号B` |
| `ADMIN_RETENTION_DAYS` | 明细保留天数（默认 180） |

- 上线检查：HTTPS 强制、请求体上限、按 token 限流、失败登录锁定、数据库文件不进 Web 目录、每日 `sqlite3 .backup` 或 `pg_dump` 备份。

## 可靠性与对账

- **幂等**：`run_id` 主键 upsert；明细 `UNIQUE(run_id, seq)`；重复上报不会重复计数。
- **补报**：执行端写本地 outbox，失败按指数退避重试；下次启动继续冲刷。
- **时钟偏差**：同时保留客户端时间与 `received_at`。
- **历史回填**：一次性脚本把既有 `run_record`/`action_record` 转成 report 上报，先干跑核对条数。
- **验收标准**：断网执行一次任务，恢复后自动补报且后台只多一条；后台数字与本地控制台一致；CSV 可对账。

## 安全与隐私

- 只上传计数、哈希、可选的标题；不上传 cookie、登录态、密钥、正文与图片。
- 上报 token 按账号隔离，泄露只需吊销单个 token。
- 管理页面登录后才能访问数据接口；token 定期轮换。

## 非目标

- 多账号批量操控、指纹伪装、验证码绕过。
- 完整的多用户权限体系（MVP 为单管理员 + 多上报 token）。

## 实施阶段

| 阶段 | 内容 |
|---|---|
| P0 | Python 后台骨架：上报 API + `run` 表 + 运行记录列表 |
| P1 | Node 版 Reporter + outbox 重试 + 历史回填 |
| P2 | 总览/趋势/账号页面 + CSV 导出 |
| P3 | 扩展版 Reporter（`chrome.alarms` 重试）+ 明细上报开关 |
| P4 | 多设备、保留策略、备份与监控 |
