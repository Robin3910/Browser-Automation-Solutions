# 线索挖掘（Lead Mining）：设计文档

## 意图

在浏览器扩展里新增一条**独立于信息流互动**的任务线：打开帖子的评论区 → 逐个进入评论者主页 →
采集画像 → 判定是否为目标客户（交易散户 / EA 技术服务商，排除外汇 IB/经纪）→
对目标客户自动关注、点赞主页帖子 → 返回评论区继续，直到设定上限。

首版只做扩展（MV3），不使用 CDP / Playwright。私信暂不实现（后续以固定模板接入）。

## 数据流

```
帖子详情页评论区
  → content script 采集评论者（用户 id、昵称、主页链接、评论内容）
  → background 队列去重
  → 打开主页 → 采集画像（昵称/简介/IP/粉丝/获赞/近期帖子）
  → 本地硬规则（IB 关键词 / 已互动 / 未成年证据）
  → AI 判定（结构化 JSON）+ 本地评分
  → target：关注 → 点赞 K 篇；maybe：只入库；reject：默认不入库
  → 返回评论区 → 循环
```

终止条件：`maxTargetsPerRun` 与 `maxCommentsScan` 任一达到，或评论区无更多新评论者，或用户停止。

## 配置（`leadMining`）

| 字段 | 说明 | 默认 |
|---|---|---|
| `enabled` | 是否启用 | true |
| `maxTargetsPerRun` / `maxCommentsScan` | 两个上限 | 10 / 200 |
| `maxProfilesPerRun` | 主页访问保护上限 | 100 |
| `profilePostsToAnalyze` | 每个主页分析几篇 | 6 |
| `targetScore` / `maybeScore` | 目标/观察分数线 | 70 / 40 |
| `minAge` | 最低年龄（只有明确证据才淘汰） | 20 |
| `saveRejected` | 是否保存淘汰线索 | false |
| `excludeKeywords` | 命中即淘汰（IB/返佣/招商…） | 见模板 |
| `likePostsPerTarget` | 每个目标点赞篇数 | 2 |
| `followTargets` / `likeTargets` | 是否自动关注/点赞 | true / true |

关注、点赞的日上限与冷却复用 `actions.follow` / `actions.like`。

## 判定协议

AI 输出（zod 校验，`src/lead/ai.ts`）：`customer_type`、`is_ib_or_broker`、`ib_evidence`、
`age_band` + `age_confidence`、`gender_band`、`trader_signals`、`lifestyle_signals`、
`qualification_score`、`decision`、`reasons`。

本地裁决（`src/lead/policy.ts`）：

- IB/经纪或 `customer_type=ib_agent` → 一律淘汰
- 明确的未成年证据（`<20` 且置信 ≥ 0.5）→ 淘汰；`unknown` 不淘汰
- 男性 +5（男女都是目标，男性权重更高），机构服务商 +10，营销号 −20
- 最终分数 ≥ `targetScore` 为目标，≥ `maybeScore` 为观察

## 页面定位（真实结构）

| 目标 | 选择器 |
|---|---|
| 评论者链接 | `.comment-item a[href*="/user/profile/"]`（`data-user-id`） |
| 昵称/评论 | `.author .name`、`.content` |
| 主页昵称/简介/IP | `.user-name`、`.user-desc`、`.user-IP` |
| 粉丝/获赞 | `.user-interactions .clickable` 内 `.count` + `.shows` |
| 主页帖子 | `section.note-item` |
| 关注 | `button.follow-button`（文本 `关注` → `已关注`） |
| 点赞 | `.note-item .like-wrapper`（`use[href="#like_b"]` → `#liked`） |

定位失败只记录一次并暂停/跳过，不反复盲试。

## 存储

- 扩展本地：IndexedDB `xhs-lead-mining`（`leads` 主表、`lead_actions` 互动流水），
  任务状态在 `chrome.storage.session`，上报 outbox 在 `chrome.storage.local`。
- 服务器：`admin/` 新增 `lead`、`lead_interaction`、`lead_run` 三张表。

`lead` 以 `(account_id, platform_user_id)` 唯一，重复上报整体 upsert；`lead_interaction`
以 `(run_id, lead_id, action, target_hash)` 去重。`status` 标注 `qualified/maybe/followed/replied/blocked`，
`followed` 字段即「是否已关注/互动过」。

## API

| 方法 | 路径 | 鉴权 | 说明 |
|---|---|---|---|
| POST | `/api/v1/leads/reports` | agent token | 批量上报线索 + 互动（幂等） |
| GET | `/api/v1/leads` | admin | 列表（判定/状态/是否关注/搜索/分页） |
| GET | `/api/v1/leads/stats` | admin | 汇总 |
| GET | `/api/v1/leads/{id}` | admin | 详情 + 互动流水 |
| PATCH | `/api/v1/leads/{id}` | admin | 改状态 / 加人工备注 |
| GET | `/api/v1/leads/export.csv` | admin | 导出 |

管理页面新增「线索」标签页：筛选、汇总卡片、列表、详情、状态/备注编辑、CSV 导出。

## MV3 约束

service worker 会休眠：状态全部持久化，`chrome.alarms` 每 30 秒兜底推进一步；
每步只做一个原子动作；导航后设置 `resumeAt` 等待页面加载。
后台标签页会被节流，建议保持小红书标签页可见。

## 风控与合规

关注/点赞均有日上限、冷却与随机化停顿；验证码/登录失效/结果不确定 → 暂停等待人工处理。
不上传 Cookie、登录态；只上传画像与判定所需字段。使用前确认平台协议允许自动化关注与点赞。

## 测试

- `tests/lead-policy.spec.ts`：IB 否决、评分加减分、观察档、未成年证据、排除词。
- `admin/tests/test_lead_api.py`：鉴权、上报幂等、筛选、详情、状态/备注、CSV、账号绑定。
