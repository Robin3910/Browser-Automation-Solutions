# 互动数据管理后台（Python）

执行端每完成一次任务就通过 `POST /api/v1/reports` 上报数据，后台写库并提供网页查看历史数据。
设计文档见 `docs/superpowers/specs/2026-12-16-admin-dashboard-design.md`。

## 本地启动

```bash
cd admin
pip install -e ".[dev]"

# Windows PowerShell
$env:ADMIN_BOOTSTRAP_ADMIN_TOKEN="dev-admin-token"
$env:ADMIN_BOOTSTRAP_AGENT_TOKEN="dev-agent-token"
$env:ADMIN_ACCOUNTS="acc-01:账号A,acc-02:账号B"
python -m xhs_admin --port 3130
```

打开 <http://127.0.0.1:3130>，用管理员 token 登录。

## 测试

```bash
cd admin
python -m pytest
```

## 上报示例

```bash
curl -X POST http://127.0.0.1:3130/api/v1/reports \
  -H "Authorization: Bearer dev-agent-token" \
  -H "Content-Type: application/json" \
  -d '{"runId":"run-demo-1","account":{"accountId":"acc-01","label":"账号A"},
       "startedAt":"2026-12-16T08:00:00Z","finishedAt":"2026-12-16T08:30:00Z",
       "summary":{"cardsScanned":10,"actionsConfirmed":3},
       "actions":[{"postHash":"abc","action":"like","outcome":"confirmed","createdAt":"2026-12-16T08:01:00Z"}]}'
```

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `ADMIN_DB_PATH` | `admin-data/admin.db` | SQLite 文件路径 |
| `ADMIN_HOST` / `ADMIN_PORT` | `0.0.0.0` / `3130` | 监听地址 |
| `ADMIN_ACCOUNTS` | `acc-01:默认账号` | 账号列表 `id:名称,id:名称` |
| `ADMIN_BOOTSTRAP_ADMIN_TOKEN` | 无 | 首次启动创建的管理 token |
| `ADMIN_BOOTSTRAP_AGENT_TOKEN` | 无 | 首次启动创建的上报 token |
| `ADMIN_BOOTSTRAP_AGENT_ACCOUNT` | `acc-01` | 上报 token 绑定的账号 |
| `ADMIN_RETENTION_DAYS` | `180` | 动作明细保留天数 |
| `ADMIN_MAX_BODY_BYTES` | `5242880` | 请求体上限 |
| `ADMIN_INSECURE_COOKIE` | 无 | 设为 `1` 时允许非 HTTPS 下登录（仅本地调试） |

## 部署（VPS）

`docker-compose.yml` 起 `admin` + `caddy` 两个容器，Caddy 自动申请 HTTPS 证书。
把域名放进 `deploy/Caddyfile` 与 `.env`（见 `deploy/.env.example`），然后 `docker compose up -d`。
