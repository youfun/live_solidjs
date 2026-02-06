# LiveSolidJS Future Roadmap & Enhancement Plan

This plan leverages the fine-grained reactivity of SolidJS and the end-to-end development paradigm of Phoenix LiveView. Features are categorized by priority and technical dependency. **Updated to reflect recent review: core app UX (forms, global context, error recovery) is promoted to P0; Agentic/AI-focused features are deprioritized until core APIs are stable.**

## 1. Core Performance & Developer Experience (High Priority - P0) ✅

These items are critical for correctness, developer productivity and production readiness.

### 1.1 `s-once` Static Properties ✅
* **Status**: Implemented and optimized.
* **Update (2026-02-06)**: Refined to zero-overhead on client-side via server-side patch filtering.

### 1.2 `useLiveEvent` — reactive wrapper for `push_event` ✅
* **Status**: Implemented.

### 1.3 `useLiveForm` — enhanced reactive forms ✅
* **Status**: Implemented with nested field and field array support.
* **New**: `use:liveSubmit` directive for cleaner JSX.

### 1.4 Global Shared Context ✅
* **Status**: Implemented via `@live_solidjs_context` and `LiveSolidProvider`.

### 1.5 Error handling & recovery (新增，P0) 🛟
* **Status**: Basic infrastructure in place via `useLiveConnection`. Robust error boundaries planned for P1.
* **Value**: Production-readiness and better UX during network/server faults.

### 1.6 Compatibility Cleanup & `s-on:` Standardization (New, P0) ✅
* **Rationale**: Remove legacy `solid_opts` and fallback logic to ensure a clean, high-performance core.
* **Action**: Unified event prefix to `s-on:` to avoid prop collisions.
* **Status**: Completed (2026-02-06).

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

### 1.1 `s-once` 静态属性 ✅
* **状态**: 已完整实现并优化。
* **更新 (2026-02-06)**: 通过服务端 Patch 过滤机制实现了客户端零开销，不再需要在前端手动维护 once 状态。

### 1.2 `useLiveEvent` — 对 `push_event` 的响应式封装 ✅
* **状态**: 已实现。

### 1.3 `useLiveForm`（升为 P0）✅
* **状态**: 已实现。支持嵌套字段、字段数组。
* **新增**: 支持 `use:liveSubmit` 指令，JSX 更加简洁。

### 1.4 全局共享上下文（升为 P0）✅
* **状态**: 已实现。通过 `@live_solidjs_context` 自动同步。

### 1.5 错误处理与恢复（新增，P0）🛟
* **状态**: 已通过 `useLiveConnection` 建立基础。计划在 P1 引入健壮的 Error Boundary。

### 1.6 架构清理与 `s-on:` 规范化 (新增, P0) ✅
* **描述**: 移除 `solid_opts` 等历史包袱，统一事件前缀为 `s-on:`。
* **状态**: 已完成 (2026-02-06)。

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
