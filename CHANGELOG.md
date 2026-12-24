# 更新日志

## 1.2.3（2026-12-24）

- **「更新」按钮改为刷新面板显示（客户端）**：点击后调用 `sessions.refresh()` 与 `sessions.refreshProjections(sessionId)` 重新读取会话列表与任务进度投影，再刷新面板显示，不向会话发送任何消息（移除 1.2.2 的 `session.prompt` 调用与 `update.prompt` 文案）。按钮在任意状态（进行中、已完成、空态）下均可用，成功显示「已更新」，失败显示「更新失败」。
- **未收尾提示**：文案去掉「点更新让助手继续更新」的指引，仅提示会话未在运行、进度可能未收尾。
- **热更新后已打开面板换用新组件（客户端）**：`apply` 时对已打开的「任务进度」原生标签调用一次 `sidebar.updateTab`（标题不变），触发 better-sidebar 重渲染标签体，使 HMR 换掉模块后已挂载的面板立即用上新组件，避免旧组件闭包与新版字典不一致（旧按钮把已删除的 i18n 键名当消息发送）。
- **测试**：`test/client-test.mjs` 断言点击后调用 `refresh`/`refreshProjections` 且不发送 prompt、成功/失败状态、已完成时按钮仍显示；`npm test` 通过。

## 1.2.2（2026-12-24）

- **「更新」按钮（客户端，1.2.3 起改为仅刷新面板显示）**：进度为进行中时，面板头部新增「更新」按钮——点击后通过 `sessions.binding(sessionId).session.prompt(..., 'queue')` 向当前会话发送一条排队指令，让助手根据本会话实际进展调用 `test_progress`（`get` → `step` → `finish`）更新并收尾进度，解决会话已跑完但面板卡在第一步的问题。发送中按钮禁用并显示「更新中…」，成功后短暂显示「已通知」，失败显示「更新失败」。新增 i18n 键 `update.button/sending/done/failed/hint/prompt`（zh/en）与样式 `.dtp-update`。
- **未收尾提示**：文案改为提示点击「更新」。
- **测试**：`test/client-test.mjs` 增加「更新」按钮显示、发送 prompt（`queue` + 文本）、成功/失败状态、已完成时隐藏的断言；`npm test` 通过。

## 1.2.1（2026-12-24）

- **收尾提醒（服务端）**：GUIDANCE 与工具描述新增第 6 条——`start` 之后必须持续推进，每完成一步立即 `step`，全部结束（含被阻塞或放弃）时务必 `finish`；上下文被压缩或隔轮后进度仍为 `active` 时先 `get` 再补收尾。解决模型只 `start` 一次、后续整场不再更新导致面板卡在第一步的问题。
- **未收尾提示（客户端）**：面板检测会话运行状态（`sessions.list` 快照 `byId[sid].running`）；当进度为 `active` 而会话已不在运行时，顶部显示黄色提示条「会话当前未在运行，进度仍为进行中（最后更新 …）——可能未收尾」。新增 i18n 键 `stale.hint`（zh/en）与样式 `.dtp-stale`。
- **测试**：`test/client-test.mjs` 增加未收尾提示显示/隐藏断言，并兼容 Node 24 的只读 `navigator`；`npm test` 通过。

## 1.2.0（2026-12-23）

按 12 条优化建议升级，兼容 1.1.0 的既有事件与投影数据。

### 服务端（index.js）

- **文本上限**：`target` 200、`objective` 500、标题 200、`note` 1000、`detail` 2000、`evidence` 4000、`location` 300、`summary` 2000 字符，超长截断并追加「…（已截断，原 N 字符）」标注，避免每次全量写状态时体积平方增长。
- **数量上限**：步骤上限 50 条（超出报错提示复用现有步骤）、收获上限 100 条（超出移出最早一条并在返回消息中说明）、过程备注只保留最近 50 条。
- **finish 语义修正**：结束时 `in_progress` 步骤标为 `completed`，`pending` 步骤标为 `skipped`（此前保留 `pending` 会导致面板显示「已完成」但进度不到 100%）；客户端在状态为 `completed` 时强制显示 100%。
- **上一轮摘要**：`start` 会保留上一轮已结束任务的 `summary`（`previous` 字段），供面板和快照显示「上一轮」。
- **快照**：`buildSnapshot` 增加「上一轮」一行，`get` 返回的 `snapshot` 同步更新。

### 客户端（client.js）

- **国际化**：文案迁入 `dsh-test-progress` 命名空间的 zh / en 字典，通过 `ctx.locale.register` 注册、`ctx.locale.bind` 取翻译；标签页标题与描述改为函数，跟随当前语言；语言切换时面板自动重渲染；缺少 locale 服务时回退内置中文。
- **可访问性**：进度条加 `role="progressbar"` 与 `aria-valuenow/min/max`、`aria-label`；当前步骤区加 `aria-live="polite"`；状态徽章加 `role="status"`；复制按钮带 `aria-label` 与焦点轮廓。
- **复制进度**：头部新增「复制进度」按钮，按当前语言生成文本快照（目标、状态、总结、上一轮、步骤、收获、最近备注），优先 `navigator.clipboard`，失败时回退 `textarea + execCommand`，按钮短暂显示「已复制 / 复制失败」。
- **时间格式**：非当天的时间显示为 `MM-DD HH:mm`；时间格式跟随当前语言。
- **严重程度文案**：`关键 / 高 / 中 / 低 / 信息`（en: Critical / High / Medium / Low / Info）。
- **上一轮摘要**：面板新增「上一轮」区块展示上一轮总结。
- **自动弹出更稳**：除 `sessions.list` 与侧边栏状态外，额外订阅当前会话绑定的 `testProgress` 投影 face；切换会话时自动换绑。
- **标签页徽章**：进行中显示 `已完成步骤/总步骤`（如 `2/5`），已结束但从未打开过的任务显示 `✓`（打开面板后消失）。

## 1.1.0（2026-12-23）

- 通用化：任意会话、任意多步骤任务都能使用；文案统一为「任务进度」。
- 显示名统一为「任务进度」：locale `meta.title`（插件管理列表）、工具调用卡片 `presentCall`、侧边栏标签。
- 内部标识保持兼容：工具名 `test_progress`、事件类型 `plugin:dsh-test-progress/update`（兼容旧 `test-progress/update`）、投影键 `testProgress`、标签页类型 `test-progress:panel`。
- 客户端优化：`Elapsed` 独立每秒刷新组件、进度刷新守卫、样式更新守卫。

## 1.0.0

- 首个版本：`test_progress` 工具 + 侧边栏「任务进度」面板，会话投影实时渲染。
