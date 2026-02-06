# LiveSolidJS Future Roadmap & Enhancement Plan

This plan leverages the fine-grained reactivity of SolidJS and the end-to-end development paradigm of Phoenix LiveView. Features are categorized by priority and technical dependency. **Updated to reflect recent review: core app UX (forms, global context, error recovery) is promoted to P0; Agentic/AI-focused features are deprioritized until core APIs are stable.**

## 1. Core Performance & Developer Experience (High Priority - P0) ✅

These items are critical for correctness, developer productivity and production readiness.

### 1.1 `s-once` Static Properties 【Backend Dependency 🟢】
* **Concept**: Mark specific large properties to be sent only during the component's initial mount and subsequent *component-lifecycle* mounts — not on every props diff.
* **Behavioral notes / edge cases**:
  * Distinguish **first-ever mount** vs **reconnect / client remount**. `s-once` should be re-sent on reconnects when the client-side component is reconstructed.
  * Maintain a per-component "already-sent" flag on the server (or encode in the mount token) — **semantics:** "send once per component instance lifecycle", not once globally.
  * Ensure `s-once` keys are excluded from diffs/props_diff when not applicable to avoid payload churn.
* **Implementation**:
  * Extend `LiveSolidJS.extract/2` to accept lifecycle context and a per-component sent marker.
  * Add tests for normal mount, reconnect, and nested component scenarios.
* **Value**: Large wins on payload reduction for static config, translations, and initial datasets.

### 1.2 `useLiveEvent` — reactive wrapper for `push_event` 【Dual-Side 🟠】
* **Rationale**: Phoenix already provides `push_event/3` for one-off server→client events. Implement a Solid-friendly reactive wrapper instead of inventing a parallel protocol.
* **API (proposal)**:
  ```ts
  const onEvent = useLiveEvent();
  onEvent("show_toast", data => toast.show(data.message));
  ```
* **Implementation**:
  * Reuse LiveView's `push_event/3` on the server.
  * Provide a lightweight client API that integrates with Solid's reactivity (no additional transport envelope).
* **Value**: Keeps compatibility with Phoenix ecosystem while providing a pleasant Solid developer experience.

### 1.3 `useLiveForm` — enhanced reactive forms (升至 P0) 【Dual-Side 🟠】
* **Rationale**: Forms are the highest-frequency surface area in real apps; parity with LiveView's `to_form/changeset` experience is essential for adoption.
* **Core features**:
  * Two-way binding helpers that map to `phx-change` / `phx-submit` semantics.
  * Server-side `Ecto.Changeset` error mapping to individual fields.
  * Declarative `form.field("name").onChange` + optimistic UI hooks and debounced sync.
* **API (proposal)**:
  ```ts
  const form = useLiveForm("user_form");
  <form use:liveSubmit={form}> ... </form>
  ```
* **Value**: Matches LiveView DX; prevents early churn and abandonment.

### 1.4 Global Shared Context (升至 P0) 【Dual-Side 🟠】
* **Rationale**: `current_user`, `locale`, `permissions` are required day one in real apps — prop-drilling is unacceptable.
* **Implementation**:
  * Provide `LiveSolidProvider` that injects a `LiveContext` from a reserved assign (e.g. `@live_solidjs_context`).
  * Allow selective subscription to global keys to minimize payloads.
* **Value**: Greatly improves ergonomics and reduces boilerplate across large apps.

### 1.5 Error handling & recovery (新增，P0) 🛟
* **Scenarios to cover**: WebSocket disconnect/reconnect, server crash, stale props, patch/merge conflicts.
* **Features**:
  * Client-side error boundary and graceful degraded UI.
  * Reconnect semantics: rehydrate `s-once` when components remount; reconcile optimistic updates.
  * Exposed hooks for retries and user-facing fallback messaging.
* **Value**: Production-readiness and better UX during network/server faults.

---

## 2. Core Architecture & Stability (Medium Priority - P1) ⚙️

These features improve long-term maintainability and enable confident evolution of the project.

### 2.1 Explicit Property Contracts (`prop_schema`) — 核心架构 (P1)
* **Rationale**: Strongly typed prop contracts are valuable for humans and tools (not just AI).
* **Goals**:
  * Compile-time validation and developer warnings.
  * Auto-generate `.d.ts` TypeScript definitions from Elixir `prop`/`emit` declarations.
* **Example**:
  ```elixir
  prop :data, :list, required: true
  prop :color, :string, default: "blue"
  emit :on_select, payload: :map
  ```
  → generates `Counter.gen.d.ts` with a precise props interface.
* **Value**: Prevents class of integration bugs and enables editor/LLM-driven DX without hallucination.

### 2.2 Component lifecycle management (新增，P1)
* **Concerns**:
  * Coordinating Solid's `onCleanup` with LiveView `terminate/2`.
  * Allowing components to declare server-side resource cleanup hooks.
  * Navigation transitions and graceful unmount semantics.
* **Value**: Necessary for memory/resource correctness in complex apps.

### 2.3 Testing & tooling (新增，P1)
* **Needs**:
  * Unit-testable Solid components with mocked LiveView connection.
  * Elixir `LiveViewTest` helpers to assert props and pushes to client.
  * E2E patterns (Playwright/Cypress) and example suites.
* **Value**: Increases confidence and reduces onboarding cost for teams.

---

## 3. Agentic DX & Developer Productivity (Lower priority — P2) 🤖

Agent-friendly features are useful but should follow once the core platform is stable.

### 3.1 `mix live_solidjs.gen` (generator) — 降级到 P2
* **Rationale**: Useful scaffolding but high maintenance cost while APIs evolve.
* **When to implement**: After core APIs (`prop_schema`, forms, lifecycle) are stable.

### 3.2 Standardized event envelope — **remove / simplify**
* **Decision**: Avoid adding a new heavy JSON envelope that conflicts with LiveView's lightweight event model.
* **Alternative**: Provide a small, well-documented TypeScript type for event shape instead of introducing a transport-level envelope.
  ```ts
  type LiveEvent<T = unknown> = { event: string; payload: T };
  ```

### 3.3 Performance profiling mode (P2)
* **Keep**: Debug overlay for prop update traces, payload sizes, and render timings.

---

## 4. Auxiliary & Migration Aids (P2+)

- `use:phx` directive — useful for migration (P2)
- Performance profiling UI — P2

---

## Missing-but-critical (summary)

- Error handling & recovery (P0) — added
- Forms parity (`useLiveForm`) (P0) — added & promoted
- Global shared context (P0) — added & promoted
- Component lifecycle coordination (P1) — added
- Testing strategy & helpers (P1) — added

---

## Suggested implementation priorities (summary table)

| Priority | Feature | New priority | Rationale |
|---|---:|---:|---|
| P0 | `s-once` static props | P0 | Payload reduction for large static data |
| P0 | `useLiveEvent` (push_event wrapper) | P0 | Reuse Phoenix primitives; Solid-friendly API |
| P0 | `useLiveForm` (forms) | P0 ↑ | Highest-frequency surface — critical for adoption |
| P0 | Global shared context | P0 ↑ | Required day-one for non-trivial apps |
| P0 | Error handling & recovery | P0 (new) | Production-readiness |
| P1 | `prop_schema` + TS generation | P1 (refined) | Compiler guarantees + TS interop |
| P1 | Component lifecycle management | P1 (new) | Resource correctness |
| P1 | Testing & tooling | P1 (new) | Ecosystem maturity |
| P2 | `mix live_solidjs.gen` | P2 ↓ | Implement after core APIs stabilize |
| P2 | `use:phx` directive | P2 | Migration convenience |
| P2 | Performance profiling | P2 | Developer tooling |
| Remove | Standardized event envelope | — | Overly prescriptive; prefer light TS typings |

---

## Implementation notes & quick wins 🔧

1. Implement `useLiveEvent` as a small, well-tested wrapper around LiveView's `push_event/3` (low-risk, high-value).
2. Prioritize `useLiveForm` + `to_form` parity: add one canonical example (user registration) and tests.
3. Add a `@live_solidjs_context` reserved assign and provide `LiveSolidProvider` client helper.
4. Add reconnect tests for `s-once` and a strategy for per-component sent markers.

---

## 中文翻译（按更新后内容）

# LiveSolidJS 路线图与增强计划（中文）

本计划利用 SolidJS 的细粒度响应式能力与 Phoenix LiveView 的端到端开发范式。功能按优先级与技术依赖分类。**更新说明：将表单、全局上下文与错误恢复等核心 UX 项目提升为 P0；将 AI/Agent 优化下调为次要优先级，先稳固核心 API。**

## 1. 核心性能与开发体验（高优先级 — P0）✅

这些功能对正确性、开发效率与生产就绪度至关重要。

### 1.1 `s-once` 静态属性 【后端依赖 🟢】
* 概念：将特定大型属性标记为仅在组件初次挂载或组件生命周期重新挂载时发送，而不是在每次 props diff 中发送。
* 边界与语义：
  * 区分“首次挂载”与“重连/客户端重建”。当客户端组件被重建时应重新发送 `s-once`。
  * 在服务端维护每个组件实例的“已发送”标记——语义为“每个组件实例生命周期内发送一次”。
  * 在不适用时将 `s-once` 从 diff 中剔除以减少载荷。
* 实现：扩展 `LiveSolidJS.extract/2`，加入生命周期上下文与 per-component 标记，并撰写重连/嵌套组件相关测试。

### 1.2 `useLiveEvent` — 对 `push_event` 的响应式封装 【双端 🟠】
* 理由：Phoenix 已有 `push_event/3`，应提供 Solid 友好的封装而非新造协议。
* 建议 API：
  ```ts
  const onEvent = useLiveEvent();
  onEvent("show_toast", data => toast.show(data.message));
  ```
* 价值：兼容 Phoenix 生态，同时提升 Solid 的开发体验。

### 1.3 `useLiveForm`（升为 P0）【双端 🟠】
* 理由：表单是高频功能；必须达到与 LiveView 的 `to_form/changeset` 相同的体验。
* 核心特性：双向绑定、Changeset 错误映射、`phx-change`/`phx-submit` 语义、乐观更新与节流同步。

### 1.4 全局共享上下文（升为 P0）【双端 🟠】
* 理由：`current_user`、`locale` 等是第一天就需要的功能，避免 prop-drilling。
* 实现：提供 `LiveSolidProvider`，约定保留 assign（如 `@live_solidjs_context`）并支持按需订阅。

### 1.5 错误处理与恢复（新增，P0）🛟
* 场景：WebSocket 断线/重连、服务端 crash、props 过期、patch 冲突等。
* 特性：客户端错误边界、重连时的 `s-once` 重发与状态重建、重试与回退 Hook。

---

## 2. 核心架构与稳定性（中优先级 — P1）⚙️

这些特性提升长期可维护性并支持有信心的演进。

### 2.1 明确的属性契约（`prop_schema`，P1）
* 目标：编译期校验、自动生成 TypeScript 定义（`.d.ts`），为人类与工具提供确定性。

### 2.2 组件生命周期管理（新增，P1）
* 关注点：协调 Solid 的 `onCleanup` 与 LiveView 的 `terminate/2`、声明式的服务端清理 Hook、导航时的优雅卸载等。

### 2.3 测试与工具链（新增，P1）
* 需求：可 Mock 的客户端单元测试、用于断言 props/push 的 Elixir 测试助手、E2E 样例套件。

---

## 3. Agentic DX 与开发效率（较低优先级 — P2）🤖

AI/Agent 功能是加分项，应在核心稳定后推进。

### 3.1 生成器 (`mix live_solidjs.gen`，P2)
* 在核心 API 稳定后再实现。

### 3.2 事件 envelope（移除/简化）
* 决策：避免新增与 LiveView 冲突的冗长 envelope，改用轻量 TS 类型约束。

---

如果您希望，我可以把上述变更整理成 PR（含 P0 的三个 issue 与实现计划）。
