# 小红书 AI 互动助手

本仓库包含**两版实现**，共用同一套 AI 判定协议、配置 schema 与策略引擎：

| 版本 | 目录 | 方案文档 | 运行方式 |
|---|---|---|---|
| Playwright/CDP 版 | `src/` | 《小红书AI互动助手技术方案_浏览器版.md》 | Node.js CLI + 本地 Web 控制台 |
| 浏览器扩展版（MV3） | `extension/` → `dist-extension/` | 《小红书AI互动助手技术方案_浏览器扩展版.md》 | Chrome 加载已解压扩展 + side panel |

> 设计原则：用户授权、单账号、低频、有上限、可随时停止。不含指纹伪装、多账号批量、验证码绕过等规避风控的机制。

## 使用比特浏览器（BitBrowser）的 CDP

比特浏览器不需要手动找端口：它在本机 `127.0.0.1:54345` 提供 Local API。窗口已打开时，可用 `/browser/ports` 拿到窗口 profile ID → 调试端口；未打开时用 `/browser/open` 启动窗口并直接返回端口。

```bash
# 查看已打开窗口的调试端口
curl -X POST http://127.0.0.1:54345/browser/ports

# 启动指定窗口（返回 data.http / data.ws）
curl -X POST http://127.0.0.1:54345/browser/open -H "Content-Type: application/json" -d "{\"id\":\"你的窗口ID\",\"queue\":true}"

# 用仓库脚本解析出 CDP URL
$env:BITBROWSER_PROFILE_ID="你的窗口ID"
node scripts/bitbrowser-cdp-url.cjs
```

把输出的 `http://127.0.0.1:<端口>` 填入 `config.json` 的 `browser.cdpUrl`，并设置 `browser.mode = "cdp"`。随后用 `npm run dev -- serve` 打开本地控制台，或执行只读冒烟：

```bash
npx tsx scripts/cdp-readonly-run.ts
npx tsx scripts/cdp-stage1-smoke.ts
```

只读脚本只读取当前小红书页面的可见卡片，不点击互动；两个脚本结束时都只断开 Playwright 的 CDP 连接，不会关闭比特浏览器窗口。

---

## 一、Playwright/CDP 版（原有实现，保留不变）

读取信息流卡片 → 调用大模型判定 → 本地策略引擎裁决 → 受控执行点赞/收藏/关注 → 全程审计。

### 快速开始

```bash
npm install
npx playwright install chromium     # 首次安装浏览器内核
npm run dev -- init                 # 生成 config.json 配置模板
npm run dev -- login                # 首次手动登录（登录态保存在 .profile/）
npm run dev -- serve                # 启动本地控制台 http://127.0.0.1:3123
```

OpenAI 兼容 API 密钥通过环境变量提供（默认 `OPENAI_API_KEY`，可在配置里改 `ai.apiKeyEnv`）。
不配置密钥时，阶段 1/2 仍然可用（仅做本地筛选/候选输出）。

### 使用 DeepSeek 模型（已配置好的开箱即用方式）

`config.json` 已预置为 DeepSeek `deepseek-v4-flash`：

```json
"ai": {
  "baseUrl": "https://api.deepseek.com",
  "model": "deepseek-v4-flash",
  "apiKeyEnv": "DEEPSEEK_API_KEY",
  "apiKey": "<你的密钥>",
  "extraBody": { "thinking": { "type": "disabled" } }
}
```

- `extraBody.thinking.type: "disabled"` 关闭思考模式：这是关键，否则 DeepSeek-V4 默认把 token 花在思考上，结构化判定响应会很慢甚至空回复。
- `deepseek-v4-flash` 是兼容旧名（官方路由到 `deepseek-flash` / V4.1-Flash），也可直接填 `deepseek-flash`。
- 若不想把密钥写入 `config.json`：删掉 `apiKey` 字段，改用终端环境变量
  `$env:DEEPSEEK_API_KEY="sk-..."`（PowerShell）或 `export DEEPSEEK_API_KEY=sk-...`（bash）。

## 命令

| 命令 | 作用 |
|---|---|
| `npm run dev -- init` | 生成 `config.json` 模板（不覆盖已有文件） |
| `npm run dev -- login` | 以持久化 profile 打开浏览器，手动登录一次 |
| `npm run dev -- serve` | 本地 Web 控制台：启动/暂停/恢复/停止、实时日志、动作记录、评论草稿审核 |
| `npm run dev -- run` | CLI 方式单次运行（无 UI） |
| `npm run dev -- run --stage 2` | 覆盖任务阶段 1/2/3 |
| `npm test` | Playwright 测试（策略引擎 + 桩页面状态机/动作 + 协调器端到端） |
| `npm run build` | 编译到 `dist/`，可用 `node dist/index.js` 运行 |

## 三个阶段（对应方案第 10 节）

- **阶段 1 只读探测**：抓取信息流卡片、滚动、去重，只输出候选清单，不执行互动。
- **阶段 2 AI 建议**：AI 输出相关性与建议动作；生成评论草稿进入审核列表；不自动互动。
- **阶段 3 受控自动互动**：逐项开启点赞/收藏/关注，含状态确认、配额、冷却、暂停/停止与审计。

## 架构

```text
src/
├── index.ts              CLI 入口（init/login/run/serve）
├── config.ts             zod 配置 schema + 模板
├── types.ts              共享类型（判定协议与安卓版一致）
├── ai.ts                 OpenAI 兼容客户端 + JSON Schema 校验 + 提示词
├── policy.ts             本地策略引擎：排除词/阈值/风险标记/动作开关/配额/冷却
├── db.ts                 SQLite 审计库（post/decision/action/run/draft）
├── runtime.ts            暂停/停止控制与页面状态断言
├── orchestrator.ts       任务协调器：采集 → 去重 → 预筛 → AI → 策略 → 动作 → 审计
├── server.ts             本地 Web 控制台（零框架）
└── browser/
    ├── connector.ts      持久化上下文 / CDP 接入
    ├── login.ts          首次手动登录流程
    ├── selectors.ts      多候选语义选择器（aria-label/文本/结构）
    ├── state.ts          页面状态机观测：feed/detail/author_page/captcha/login
    ├── feed.ts           卡片解析、采集、滚动、打开卡片
    └── actions.ts        点赞/收藏/关注执行与状态确认
```

### 关键机制

- **元素定位**：每个目标维护多个候选选择器，定位失败进入暂停而非猜测点击；每轮重新获取句柄，不缓存跨滚动句柄。
- **动作确认**：真实鼠标点击一次 → 等待 `aria-pressed`/class/文本变化（有限时长）→ 无法确认标记 `unknown` 并暂停，不自动重试。
- **关注防误关**：进入作者主页后校验昵称一致才点击关注。
- **收藏弹窗**：只选择配置中预设的默认收藏夹；弹窗结构不匹配则暂停。
- **安全停止**：验证页/登录失效/AI 连续失败/动作结果不确定 → 暂停等待人工处理；停止后不执行排队动作。

## 浏览器接入方式

- `browser.mode = "launch"`（默认）：Playwright 持久化上下文，profile 在 `browser.userDataDir`（默认 `.profile/`）。
- `browser.mode = "cdp"`：接入已开放调试端口的浏览器，如
  `chrome.exe --remote-debugging-port=9222 --user-data-dir=<专用目录>`，配置 `browser.cdpUrl`。

仅使用调试端口与用户数据目录等必要参数，不添加任何指纹伪装参数。

## 配置要点（config.json）

| 字段 | 说明 |
|---|---|
| `task.interestTopics` / `excludeKeywords` | 兴趣主题与本地排除词（命中排除词不调用 AI） |
| `task.stage` | 1/2/3，对应上文的阶段 |
| `task.maxCardsPerSession` | 单会话最多处理卡片数 |
| `task.blockedPostTypes` / `blockingRiskFlags` | 命中即不执行动作的帖子类型/风险标记 |
| `thresholds` | like/favorite/follow/draftComment 的相关性阈值 |
| `minConfidence` | 低于则全部拒绝 |
| `actions.*` | 每个动作的开关、日上限、冷却毫秒 |
| `ai.enableScreenshot` | 封面截图上传（默认关闭） |
| `ai.dailyCallLimit` | AI 每日调用上限（含成本保护） |
| `dirs.keepRuns` | trace/截图保留的任务数 |

## 数据与隐私

- 仅上传判定所需的最小文本（标题/摘要/作者/话题）；截图上传默认关闭。
- 审计库 `data/audit.db`、日志与截图在 `artifacts/`；浏览器 profile `.profile/` 含登录态。
- 以上目录均已加入 `.gitignore`，请勿提交到版本库。密钥建议用环境变量，不要写入配置文件。

## 平台政策提醒

使用前请确认小红书当前用户协议与自动化政策是否允许自动点赞、收藏、关注。
若不允许，请仅使用阶段 1/2（内容筛选与人工操作建议），关闭自动动作。

## 测试

```bash
npm test
```

覆盖：信息流卡片解析、滚动懒加载、验证页/登录页状态识别、点赞/收藏/关注状态确认、
控件缺失/无状态变化/昵称不一致等失败路径、策略引擎（阈值/配额/冷却/排除词/阶段）、
协调器端到端（阶段 1 只读、阶段 2 草稿、阶段 3 动作审计、AI 连续失败暂停），
以及扩展版 DOM 逻辑与两版共享协议（哈希/配置 schema）的一致性测试。

---

## 二、浏览器扩展版（MV3）

按《小红书AI互动助手技术方案_浏览器扩展版.md》实现。不需要 Node 运行时，复用你日常浏览器的登录态。

### 安装

```bash
npm install
npm run build:extension
```

构建产物在 `dist-extension/`。安装步骤：

1. Chrome / Edge 打开 `chrome://extensions`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展」→ 选择 `dist-extension/` 目录
4. 点击工具栏扩展图标（或右键 → 打开侧边栏）打开控制台

### 使用

1. 在浏览器里**手动登录小红书**，并停留在一个小红书标签页（保持可见）
2. 在 side panel 填入 API 密钥（DeepSeek 已预填模型 `deepseek-v4-flash`）和兴趣主题，点「保存配置」
3. 阶段从 1（只读探测）开始，点「启动任务」，观察实时日志与候选列表
4. 满意后切到阶段 2（AI 判定 + 评论草稿），最后按需切到阶段 3（受控互动）

### 架构与复用

```text
extension/
├── public/
│   ├── manifest.json          MV3 清单（最小权限：storage/alarms/sidePanel/activeTab/scripting）
│   └── panel.html             side panel 控制台
└── src/
    ├── background/index.ts    SW 调度：alarms 每 30s 推进一步、AI 调用、策略裁决、审计
    ├── content/
    │   ├── index.ts           消息入口（响应 background 指令）
    │   └── dom.ts             原生 DOM 采集/动作/状态机（对应 Node 版 browser/*）
    ├── panel/index.ts         控制台逻辑
    └── shared/
        ├── idb-audit.ts       IndexedDB 审计（接口兼容 Node 版 AuditStore）
        ├── storage.ts         config/运行状态持久化（storage.local / session）
        ├── messages.ts        content ↔ background ↔ panel 消息协议
        └── utils-browser.ts   与 Node 版一致的纯 JS SHA-256（哈希结果完全相同）
```

**直接复用的原有模块**（两版共用，避免重复实现）：

- `src/types.ts` — 判定协议与动作类型
- `src/config-schema.ts` — 从原 `src/config.ts` 抽出的纯配置 schema（原版通过 re-export 保持兼容）
- `src/ai.ts` — AIClient + JSON Schema 校验 + 提示词（原生 `fetch`，浏览器可用）
- `src/policy.ts` — 策略引擎（阈值/配额/冷却/排除词）
- `src/browser/selectors.ts` — 语义选择器库（扩展用原生 DOM 实现同样的定位逻辑）

### MV3 约束与限制

- service worker 空闲约 30 秒会休眠：状态保存在 `storage.session`，`chrome.alarms` 每 30 秒唤醒一次，每次只推进一步
- 后台标签页会被节流：建议保持小红书标签页可见；最小化期间不保证节奏
- 扩展商店对自动操作第三方网站审核严格：个人使用按「加载已解压的扩展」安装，不上架
- 浏览器不支持未打包扩展时，退回 Playwright 版

### 数据、隐私与合规

- 配置与 API 密钥存于 `chrome.storage.local`（仅本机）；审计在 IndexedDB；side panel 可导出脱敏 JSON
- **数据上报（可选）**：设置抽屉里填「管理后台地址 / 上报 token / 账号」，任务结束（完成或停止）时把本次汇总与帖子级明细上报到管理后台；失败存入 `chrome.storage.local` 的 outbox，后续 alarm 自动补报。manifest 的 `host_permissions` 需包含后台域名。
- 只读取当前小红书标签页的可见内容，不读取其他站点、Cookie 或历史
- API 请求由 background 发起（规避页面 CSP/CORS），host_permissions 仅小红书域名与 AI API 域名
- 出现验证码/登录失效/动作状态不确定时自动暂停；停止后丢弃待执行队列，不自动重试上一次点击
- 使用前请确认小红书用户协议是否允许自动化互动；若不允许，请停留在阶段 1/2

### 扩展版验证

```bash
npm run build:extension              # 构建扩展到 dist-extension/
npx tsc -p tsconfig.extension.json   # 扩展代码类型检查
npm test                             # 含 9 项扩展 DOM 测试 + 3 项共享协议测试
```

---

## 三、数据管理后台（admin/，Python）

执行端每完成一次任务，就把本次运行的数据（汇总 + 帖子级明细）上报到管理后台；
后台写库留存，并提供网页查看历史数据、趋势与账号维度统计。

| 部分 | 位置 | 说明 |
|---|---|---|
| 后台服务 | `admin/`（FastAPI + SQLite） | 接收入库、查询 API、管理页面、VPS 部署文件 |
| 上报端 | `src/reporter/` | 组包（配置白名单化）、outbox 落盘与指数退避重试 |
| 设计文档 | `docs/superpowers/specs/2026-12-16-admin-dashboard-design.md` | 架构、契约、表结构、安全与实施阶段 |

### 启动后台

```bash
cd admin
pip install -e ".[dev]"

# PowerShell：初始化管理员与上报 token
$env:ADMIN_BOOTSTRAP_ADMIN_TOKEN="dev-admin-token"
$env:ADMIN_BOOTSTRAP_AGENT_TOKEN="dev-agent-token"
$env:ADMIN_ACCOUNTS="acc-01:账号A,acc-02:账号B"
python -m xhs_admin --port 3130
```

浏览器打开 <http://127.0.0.1:3130>，用管理员 token 登录。
页面包含：总览（汇总卡片 + 每日趋势图）、运行记录（筛选/分页/详情/配置快照）、
动作明细（按动作/结果/时间筛选、CSV 导出）、账号列表。

### 执行端上报配置（config.json）

```json
"reporting": {
  "endpoint": "https://admin.example.com",
  "token": "",
  "tokenEnv": "ADMIN_REPORT_TOKEN",
  "accountId": "acc-01",
  "accountLabel": "账号A"
}
```

token 建议放环境变量 `ADMIN_REPORT_TOKEN`。`npm run dev -- run` 与 `serve` 控制台启动的任务都会在结束时自动上报；
上报失败会写入 `data/report-outbox.json`，下次启动任务前自动补报（后台按 `runId` 幂等去重）。
`endpoint` 留空则不上报，行为与之前完全一致。

### 部署到 VPS

服务器上的一键部署（拉取 main 最新代码 → 重建镜像 → 重启 → 健康检查）：

```bash
/root/xhs-admin/deploy.sh            # 拉取最新代码并部署
/root/xhs-admin/deploy.sh --no-pull  # 只重建重启
```

服务器目录布局：

| 路径 | 说明 |
|---|---|
| `/root/xhs-admin/repo` | git 仓库（脚本会 `git reset --hard origin/main`） |
| `/root/xhs-admin/env` | 环境变量（token、账号），不随代码更新，权限 600 |
| `/root/xhs-admin/deploy.sh` | 一键部署入口 |
| `/data/xhs-admin/admin.db` | 数据库 |

服务监听 `0.0.0.0:3130`。后续上 https：在 nginx 里把 443 反代到 `127.0.0.1:3130`
（示例见 `admin/deploy/nginx-xhs-admin.conf.example`），并把 env 里的 `ADMIN_BIND=127.0.0.1` 改掉对外暴露。

### 测试

```bash
cd admin && python -m pytest     # 14 项后台 API/鉴权/幂等/分页/登录测试
npm test                        # Node 侧含 reporter 测试（含对接真实 Python 后台的端到端幂等测试）
```
