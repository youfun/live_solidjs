# LiveSolidJS 路线图与增强计划（中文）

本路线图结合 SolidJS 的细粒度响应式与 Phoenix LiveView 的端到端开发范式，按优先级与技术依赖列出未来计划。

**更新要点：将表单、全局上下文与错误恢复等核心 UX 项目提升为 P0；将 AI/Agent 相关功能暂时下调为次要优先级，先稳固核心 API。**

---

## 1. 核心性能与开发体验（高优先级 — P0） ✅

这些功能直接影响正确性、开发效率与生产就绪度，应优先实现。

### 1.1 `s-once` 静态属性（后端 🟢）
- 概念：将部分大型属性标记为仅在组件“生命周期初次挂载”时发送，而不是随每次 props diff 下发。
- 语义与边界：
  - 区分“首次页面挂载”与“断线重连后客户端重建”：当客户端组件被销毁后重建时，应重新发送 `s-once`。
  - 语义为“每个组件实例生命周期内发送一次”，而不是全局只发一次。
  - 在不适用的情况下将 `s-once` 从 `props_diff` 中剔除以避免载荷浪费。
- 实现要点：扩展 `LiveSolidJS.extract/2`，支持生命周期上下文与 per-component 已发送标记；增加重连/嵌套场景测试。
- 价值：显著减少大型静态配置、翻译字符串或初始数据集的 WebSocket 负载。

### 1.2 `useLiveEvent`（对 `push_event/3` 的响应式封装）【双端 🟠】
- 理由：Phoenix 已具备 `push_event/3`，不应发明兼容性更差的新传输协议；需提供 SolidJS 友好的响应式 API。
- 建议 API：
  ```ts
  const onEvent = useLiveEvent();
  onEvent("show_toast", data => toast.show(data.message));
  ```
- 实现要点：服务端继续使用 `push_event/3`；客户端提供轻量订阅/解绑与 Solid 集成（无额外 envelope）。
- 价值：兼容生态、低风险、开发体验显著提升。

### 1.3 `useLiveForm`（表单集成，升为 P0）【双端 🟠】
- 理由：表单是 Web 应用中最高频的功能；要与 LiveView 的 `to_form/changeset` 体验等价才能保证采用率。
- 核心能力：
  - 双向绑定 helper 映射到 `phx-change` / `phx-submit`。
  - 将服务端 `Ecto.Changeset` 的错误映射到具体字段并在客户端显示。
  - 支持乐观更新、节流/去抖同步，以及字段级 API（如 `form.field("name").onChange`）。
- 建议示例：
  ```tsx
  const form = useLiveForm("user_form");
  <form use:liveSubmit={form}> ... </form>
  ```
- 价值：与 LiveView 保持 DX 等价，减少用户流失。

### 1.4 全局共享上下文（升为 P0）【双端 🟠】
- 理由：`current_user`、`locale`、`permissions` 等全局状态是大多数应用“第一天”就需要的功能，prop-drilling 会严重影响可维护性。
- 实现要点：
  - 提供 `LiveSolidProvider` 与 `LiveContext`，约定服务端 assign（例如 `@live_solidjs_context`）作为数据源。
  - 支持按需订阅（只订阅必要键）以减少数据流量。
- 价值：改善可用性并减少模板样板代码。

### 1.5 错误处理与恢复（新增，P0） 🛟
- 场景：WebSocket 断线/重连、服务端 crash、props 过期或 patch 冲突、`push_event` 失败等。
- 建议能力：
  - 客户端错误边界（降级 UI）与可配置回退策略。
  - 重连语义：组件重建时重发 `s-once` 并与乐观更新进行冲突解决。
  - 暴露重试 Hook 与用户友好提示。
- 价值：提高生产环境的健壮性与用户体验。

---

## 2. 核心架构与稳定性（中优先级 — P1） ⚙️

这些功能提升长期可维护性与演进安全。

### 2.1 明确的属性契约（`prop_schema`，P1）
- 理由：属性契约对人类开发者与工具（IDE、类型系统、LLM）同样重要。
- 目标：在 Elixir 层提供声明式 `prop`/`emit` DSL，并自动生成 `.d.ts`：
  ```elixir
  prop :data, :list, required: true
  prop :color, :string, default: "blue"
  emit :on_select, payload: :map
  ```
  → 生成 `Counter.gen.d.ts`，使 TS/编辑器获得精确类型信息。
- 价值：消除跨语言集成错误，提升 DX 与自动化能力。

### 2.2 组件生命周期管理（新增，P1）
- 关注点：
  - 将 Solid 的 `onCleanup` 与 LiveView 的 `terminate/2` 做明确契约化对齐。
  - 允许组件声明服务端清理 Hook（例如释放长期订阅或临时资源）。
  - 导航/切换时的优雅卸载与过渡处理。
- 价值：避免内存/资源泄漏，支持复杂页面场景。

### 2.3 测试与工具链（新增，P1）
- 需求：
  - 支持使用 Mock LiveView 连接的客户端单元测试模板（便于 CI 快速验证组件行为）。
  - 在 Elixir 端提供 `LiveViewTest` 助手以断言 props、pushes 与事件。
  - 提供 E2E 示例（Playwright/Cypress）与最佳实践文档。
- 价值：降低回归风险，提升团队采纳率。

---

## 3. Agentic DX 与开发效率（低优先级 — P2） 🤖

AI/Agent 相关功能是加分项，应在核心稳定后推进。

### 3.1 生成器：`mix live_solidjs.gen`（降为 P2）
- 理由：脚手架有用但维护成本高；应在核心 API 稳定后再实现。

### 3.2 事件 envelope（移除/极简化）
- 决策：避免引入与 LiveView 原生事件模型冲突的笨重 envelope。
- 替代方案：提供轻量的 TS 类型约束，例如：
  ```ts
  type LiveEvent<T = unknown> = { event: string; payload: T };
  ```

### 3.3 性能分析模式（P2）
- 保留：Debug 面板显示 prop 更新、渲染时长与载荷大小，帮助性能调优。

---

## 4. 迁移辅助与辅助工具（P2+）
- `use:phx` 指令 — 便于从纯 LiveView 迁移（P2）。
- 性能分析 UI — P2。

---

## 缺失但关键的补充（汇总）
- 错误处理与恢复（P0）— 新增并上升优先级。
- 表单（`useLiveForm`）完全兼容 Changeset（P0）— 提升为首要交付项。
- 全局共享上下文（P0）— 必需项。
- 组件生命周期契约（P1）— 新增。
- 测试策略与示例（P1）— 新增。

---

## 建议的实现优先级（快速表）

| 优先级 | 功能 | 说明 |
|---|---|---|
| P0 | `s-once`（重连语义） | 减少静态数据载荷、处理重连场景 |
| P0 | `useLiveEvent`（`push_event` 封装） | 低风险、兼容性好、体验提升 |
| P0 | `useLiveForm`（Changeset 对齐） | 高频场景，影响采用率 |
| P0 | 全局共享上下文 | 日常应用必需，避免 prop-drill |
| P0 | 错误处理与恢复 | 生产就绪性的关键 |
| P1 | `prop_schema` + `.d.ts` 生成 | 类型安全與编辑器支持 |
| P1 | 生命周期管理 | 资源正确性與卸载行为 |
| P1 | 测试与工具链 | 团队采纳与持续回归保护 |
| P2 | `mix live_solidjs.gen` | 等核心 API 稳定后实现 |
| P2 | `use:phx` 指令 | 迁移便利工具 |
| 移除 | 重型事件 envelope | 过度设计，改用轻量 TS 约束 |

---


-

