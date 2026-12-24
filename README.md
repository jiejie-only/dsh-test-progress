# dsh-test-progress

DSH 右侧边栏「任务进度」插件：任意会话、任意多步骤任务（渗透测试、编码改造、文档撰写、调研分析、运维排障等）中，由 Agent 调用 `test_progress` 工具，把目标、步骤、当前步骤、收获（发现项）与证据实时写入会话事件，侧边栏标签页自动打开并随每次调用即时刷新。工具名沿用 `test_progress`（保持既有日志兼容），但不再限定测试场景。

![任务进度面板](preview.png)

## 特性

- 任务进度面板：目标与说明、总体进度条、当前步骤高亮、步骤列表（状态标签 / 加载动画 / 备注）、收获（按等级着色，含位置、说明、证据原文）、过程记录、同步状态、用时（仅用时组件每秒刷新）。
- 自动弹出：任务开始时自动在右侧边栏打开「任务进度」标签页（每个 run 只自动打开一次，可手动关闭；随时可从侧边栏标签菜单重新打开）。同时监听 `sessions.list`、侧边栏状态与当前会话的 `testProgress` 投影 face，切换会话自动换绑。
- 标签页徽章：进行中显示 `已完成/总步骤`，已结束但从未打开过的任务显示 `✓`（打开面板后消失）。
- 任务总结与「上一轮」摘要：`finish` 后展示任务总结；下一轮 `start` 会保留上一轮已结束任务的总结。
- 头部「复制进度」按钮：按当前语言生成文本快照并复制到剪贴板（`navigator.clipboard`，失败回退 `textarea + execCommand`）。
- 头部「更新」按钮：点击后调用 `sessions.refresh()` 与 `sessions.refreshProjections(sessionId)` 重新读取会话列表与任务进度投影，再刷新面板显示，不向会话发送任何消息。任意状态下都可用；更新中按钮禁用并显示「更新中…」，成功短暂显示「已更新」，失败显示「更新失败」。
- 界面文案支持 zh / en（`ctx.locale.register` 注册 `dsh-test-progress` 命名空间），语言切换即时生效，缺少 locale 服务时回退内置中文。
- 可访问性：进度条 `role="progressbar"` + `aria-valuenow`，当前步骤区 `aria-live="polite"`，状态徽章 `role="status"`。
- 历史兼容：会话日志中的旧事件类型 `test-progress/update` 仍被投影读取。

## 依赖

- DSH `>=0.3.0-rc.1 <0.4.0`。
- `@deepseek-ai/dsh-session-store`（`peerDependencies`）：服务端通过 `appendPluginRecord` 写入可忽略插件事件（`ignorable: true`）。
- 面板 UI 依赖第三方插件 [`dsh-better-sidebar`](https://github.com/omdsh-dev/DSH-better-sidebar) 提供的 `betterSidebar` 服务。未安装它时 `test_progress` 工具仍可用（进度写入会话投影），但右侧面板不会注册。

## 安装

在 DSH 插件管理界面 **Plugins** > **Add plugin**：

1. 先安装面板依赖 `dsh-better-sidebar`（可选；未装时 `test_progress` 工具仍可用，但没有侧边栏面板）。
2. 再安装本插件：输入 npm 包名 `dsh-test-progress`，或选择本地目录（本仓库目录）。

修改 `index.js` 后需重启 DSH 应用（或重新加载宿主插件）才会生效；仅改 `client.js` 时，在 DSH 前端 dev 构建运行期间可由 HMR 热更新，否则刷新页面。

## 工具：`test_progress`

每次调用通过 `appendPluginRecord(session, 'plugin:dsh-test-progress/update', { progress })` 写入可忽略插件事件（`ignorable: true`），前端投影 `testProgress` 自动更新。

| action | 参数 | 说明 |
| --- | --- | --- |
| `start` | `target`（必填）、`objective`、`steps`（字符串数组） | 开始新一轮任务，重置进度；第一步进入 `in_progress` |
| `step` | `id`（`s1`、`s2`…）、`status`（`pending`/`in_progress`/`completed`/`blocked`/`skipped`）、`title`、`note` | 更新步骤状态；省略 `id` 时操作当前步骤；带 `title` 时可追加新步骤 |
| `finding` | `title`（必填）、`severity`（`critical`/`high`/`medium`/`low`/`info`）、`detail`、`evidence`、`location` | 记录收获，自动编号 `f1`、`f2`… |
| `note` | `text`（必填） | 记录过程备注 |
| `finish` | `summary` | 结束任务；进行中的步骤自动标为已完成，待开始的步骤标为已跳过 |
| `get` | 无 | 读取当前进度，并返回可读文本 `snapshot` |

`get` 之外的 action 在任务已结束后调用会自动重新激活本轮任务（清除总结与完成时间），方便继续推进。工具描述与 `start` 返回内容中已内嵌使用指引：任何会话的任何多步骤任务都可使用，单步问答或一句话就能完成的事无需调用。

### 文本与数量上限

| 字段 | 上限 |
| --- | --- |
| `target` | 200 字符 |
| `objective` | 500 字符 |
| 步骤 / 收获标题 | 200 字符 |
| `note` | 1000 字符 |
| `detail` | 2000 字符 |
| `evidence` | 4000 字符 |
| `location` | 300 字符 |
| `summary` | 2000 字符 |
| 步骤数 | 50 条（超出报错，提示复用现有步骤） |
| 收获数 | 100 条（超出移出最早一条并在返回消息说明） |
| 过程备注 | 只保留最近 50 条 |

超长文本会被截断并追加「…（已截断，原 N 字符）」标注。`start` 会保留上一轮已结束任务的 `summary` 到 `previous` 字段，供面板显示「上一轮」。

### 显示名与兼容标识

显示名统一为「任务进度」：侧边栏标签、插件管理标题（locale `meta.title`，英文界面为 `Task Progress`）、对话里的工具调用卡片标题（`presentCall`）。模型调用的工具标识仍为 `test_progress`（API 只接受 ASCII 工具名）；事件类型 `plugin:dsh-test-progress/update`、投影键 `testProgress`、标签页类型 `test-progress:panel` 保持不变。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.js` | 服务端插件：注册 `test_progress` 工具与 `testProgress` 会话投影 |
| `client.js` | 前端插件：注册右侧边栏「任务进度」标签页，订阅会话投影实时渲染 |
| `cordis.patch.yml` | bundle 补丁，向 profile 插入 `dsh-test-progress` 插件条目 |
| `package.json` | bundle / client 清单（含 peerDependencies、locale 与 icon 导出） |
| `locale/en.json`、`locale/zh.json` | 插件显示名与描述（插件管理列表读取 meta.title / description） |
| `icon.svg` | 插件图标 |
| `CHANGELOG.md` | 版本更新记录 |
| `test/` | 无 DSH 运行时的冒烟测试（服务端 stub + 客户端 React 桩） |

## 开发与测试

```bash
npm test
```

- `test/test.mjs`：通过 ESM loader 把 `@deepseek-ai/dsh-session-store` 映射到 `test/stub-session-store.mjs`，覆盖 start / step / 新建步骤 / finding / note / finish / get / 重新激活 / 文本截断 / 数量上限 / 上一轮摘要 / 旧事件类型回放。
- `test/client-test.mjs`：用最小 React 与浏览器桩加载 `client.js`，检查 locale 注册、标签页注册与徽章、面板渲染、可访问性属性与空态。

## 许可证

[MIT](LICENSE)
