# 侧栏设置齿轮与配额阈值开放（小型设计）

日期：2026-12-14

## 意图

把小红书扩展侧栏变成“主视图极简、设置可按需展开”的结构：

1. 右上角放齿轮按钮，点击后以覆盖式抽屉展示所有配置项；关闭抽屉后主视图只剩任务状态、任务控制、本次运行、实时日志、草稿与使用提示。
2. 实时日志紧跟在【任务控制】下方，便于启动后立即看执行过程。
3. 把每日互动上限和相关性阈值开放到设置里：点赞、收藏、关注、评论各有每日上限和相关性阈值；保留现有开关、阶段、扫描数、卡片间隔、主题、API Key、模型等配置。

## 目标

- 用户在侧栏能直接配置：`actions.like/favorite/follow.dailyLimit`、`thresholds.like/favorite/follow/draftComment`。
- 新增评论日上限：达到上限后不再生成或发布评论。
- 所有配置仍走现有自动保存（change 即保存），不新增保存按钮。
- 设置抽屉支持滚动、Esc 关闭、点击遮罩关闭；抽屉打开时也不影响后台轮询。

## 非目标

- 不重做扩展的调度状态机。
- 不修改 AI 供应商或请求协议。
- 不把 Playwright 版 CLI 的配置 UI 一起改掉（本需求只针对浏览器扩展侧栏）。

## 约束

- 仍使用 `extension/public/panel.html` 内联 CSS + `extension/src/panel/index.ts` 原生 TS；不引入前端框架。
- `body` 宽度 380px；抽屉以覆盖层呈现，不能把主视图挤压到不可读。
- `src/config-schema.ts` 是 Playwright 版与扩展版共用 schema，新增字段必须有默认值，保证旧配置迁移无感。
- `src/policy.ts` 的 `AuditStore` 接口需要支持按 action 统计当日数量，评论需复用该能力。

## 方案选择

1. **覆盖式设置抽屉（采用）**：齿轮打开右侧抽屉，配置可滚动；主视图保持紧凑，日志紧随任务控制。代价是需要补遮罩、Esc、焦点管理等少量交互代码。
2. **就地折叠配置区**：实现最少，但展开后会把实时日志推到很下方，与用户希望日志靠前的目标冲突，不采用。
3. **主视图/设置视图 Tab**：信息架构清晰，但无法在设置时顺手看日志，也不采用。

## 实现决定

### 配置 schema

- `actions` 增加 `comment: ActionSwitchSchema`，默认 `{ enabled: false?, dailyLimit: 10, cooldownMs: 0 }`。但 `ActionType` 当前只有 like/favorite/follow，评论动作不是同一执行路径；因此**不复用 ActionSwitchSchema 结构**，改为在 `actions.comment` 下新增最小字段：
  - `dailyLimit: z.number().int().min(0).default(10)`
  - `thresholds.draftComment` 继续作为评论相关性阈值。
- 评论实际执行路径：`PolicyEngine.canDraftComment()` 增加 `commentDailyLimit` 检查；发布评论前再次检查（通过已有 `store.countActionsToday('draft_comment'?)` 或统一 action 名）。若现有审计计数没有 comment 类别，则新增 `comment` 到 `ActionType` 会影响面太大；优先在审计 store 增加专用 `countCommentsToday()`，并在发布成功后调用记录方法。发布流程现状需在实现时核对，选定最小改动路径。
- Playwright 版和扩展版共用 schema，旧文件缺字段时 zod 默认值兜底。

### 面板结构

- `header` 增加 `#openSettings` 齿轮按钮（aria-label、title）。
- 主视图顺序：任务控制 → 实时日志 → 本次运行 → 评论草稿 → 使用提示。
- 配置整块移入 `<div id="settingsOverlay" class="overlay" hidden>` + `<aside class="drawer">`：
  - 抽屉头部标题“设置”和关闭按钮 `#closeSettings`。
  - 抽屉 body 为原配置表单，新增网格化“互动配额与阈值”区，每个动作一行：开关、每日上限、相关性阈值。
  - 底部保留“导出审计 JSON”和自动保存提示。
- 点击齿轮打开；点击遮罩、关闭按钮、Esc 关闭。打开时把焦点移到关闭按钮；关闭后把焦点还给齿轮。

### 面板脚本

- `CONFIG_INPUT_IDS` 增加所有新字段；`loadConfig()` / `saveConfig()` 双向绑定。
- `saveConfig()` patch 包含 `thresholds` 和 `actions.*.dailyLimit`；新评论上限字段按实现决定中的 schema 名写入。
- 设置抽屉不隔离事件：change 事件仍然触发 `saveConfig()`；轮询 `refresh()` 只在 `configLoaded` 后加载一次，避免覆盖正在编辑的输入。
- 测试更新：`tests/extension-autosave.spec.ts` 覆盖新字段保存、齿轮开合、日志 DOM 顺序。

## 待实现者决定

- 评论发布成功后审计记录的具体调用点（发布流程在 `extension/src/content/dom.ts` 与 background 之间），以实现时代码现状为准，原则是最小改动且确保计数准确。
