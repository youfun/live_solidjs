# 质量审查报告：`s-once` 与 `useLiveEvent`

> 审查日期：2026-02-06

---

## 一、`s-once` 静态属性（后端 + 前端）

**总评：✅ 实现完整，质量良好，测试覆盖有缺口。**

### 1.1 后端（Elixir）

| 检查项 | 状态 | 位置 | 说明 |
|--------|------|------|------|
| 键提取与归一化 | ✅ | `lib/live_solidjs.ex` L162-177 `normalize_once_keys/1` | 支持 atom/string，统一存入 MapSet |
| props 分离 | ✅ | `lib/live_solidjs.ex` L179-187 `split_once_props/2` | 将 once 属性从常规 props 中拆出 |
| 仅首次/重连发送 | ✅ | `lib/live_solidjs.ex` L126 `props_once: init or dead` | `dead`（断连）时重新发送，符合 spec |
| diff 中自动剔除 | ✅ | `lib/live_solidjs.ex` L74 | once 属性在 `split_once_props` 后不进入 `calculate_props_diff` |
| 渲染输出 | ✅ | `lib/live_solidjs.ex` L148 | `data-props-once` 独立属性输出 |
| 测试：静态渲染 | ✅ | `test/live_solidjs_test.exs` L120-144 | 验证 `data-props-once` 正确输出 |
| 测试：重连场景 | ❌ 缺失 | — | spec 明确要求，当前无测试 |
| 测试：嵌套场景 | ❌ 缺失 | — | spec 明确要求，当前无测试 |

### 1.2 前端（TypeScript）

| 检查项 | 状态 | 位置 | 说明 |
|--------|------|------|------|
| mounted 合并 once props | ✅ | `assets/js/live_solidjs/hooks.tsx` L193-217 | `onceProps` 合并入初始 store |
| `_onceKeys` 跟踪 | ✅ | `assets/js/live_solidjs/hooks.tsx` L194 | `Set<string>` 存储 once 键名 |
| updated diff 模式过滤 | ✅ | `assets/js/live_solidjs/hooks.tsx` L312 | `isOncePath()` 过滤 patch |
| updated full-props 模式过滤 | ✅ | `assets/js/live_solidjs/hooks.tsx` L336 | `!this._onceKeys?.has(key)` 跳过 |
| 测试：full-update 保留 | ✅ | `assets/js/live_solidjs/hooks.test.tsx` L252-269 | 验证 once prop 不被覆盖 |
| 测试：diff-patch 过滤 | ✅ | `assets/js/live_solidjs/hooks.test.tsx` L271-290 | 验证 once key 的 patch 被忽略 |

### 1.3 已知缺陷

1. **缺少重连/嵌套后端测试** — spec 明确要求，需补充 connected socket 场景下 `once_props` 被剔除的行为验证。
2. **`_onceKeys` 初始化后不可变** — 若后端动态变更 `s-once` 列表，客户端不会感知。属合理限制但未文档化。

---

## 二、`useLiveEvent`（双端）

**总评：⚠️ 已重构为 Phoenix 标准 `phx:` window 事件协议。**

### 2.1 重构说明

原实现通过 `useLiveSolidJS()` context 调用 Phoenix hook 的 `handleEvent`/`removeHandleEvent`。虽可工作，但与 Phoenix `push_event/3` 的标准客户端消费模式（`phx:` 前缀 window 事件）不一致。

已重构为直接监听 `window` 上的 `phx:${event}` 事件，与 Phoenix 官方文档一致。

### 2.2 重构前后对比

| 维度 | 重构前 | 重构后 |
|------|--------|--------|
| 依赖 | `useLiveSolidJS()` context | 无依赖 |
| 监听方式 | `liveRef.handleEvent(event, cb)` | `window.addEventListener("phx:${event}", handler)` |
| 清理方式 | `liveRef.removeHandleEvent(ref)` | `window.removeEventListener(...)` |
| SSR 处理 | `onMount` + try/catch | `onCleanup`（SSR 时不执行，天然安全） |
| Phoenix 兼容性 | 间接（通过 hook 方法） | 直接（原生 `phx:` 事件） |

### 2.3 当前状态

| 检查项 | 状态 | 位置 | 说明 |
|--------|------|------|------|
| 实现 | ✅ | `assets/js/live_solidjs/useLiveEvent.ts` | 36 行，零依赖 |
| 类型定义 | ✅ | `assets/js/live_solidjs/index.d.mts` L48-51 | 签名未变，无 breaking change |
| 测试：订阅/解绑 | ✅ | `assets/js/live_solidjs/useLiveEvent.test.tsx` | 真实 `CustomEvent` 分发 |
| 测试：多事件独立 | ✅ | 同上 | 两个事件互不干扰 |
| 测试：payload 传递 | ✅ | 同上 | 嵌套对象正确传递 |
| 服务端 | ✅ 无需改动 | — | 直接使用 Phoenix 原生 `push_event/3` |

### 2.4 API 签名说明

| | Spec 建议 | 实际实现 |
|--|-----------|---------|
| 调用方式 | `const onEvent = useLiveEvent(); onEvent("name", cb)` | `useLiveEvent("name", cb)` |

实际 API 更简洁，监听多个事件调用多次即可。属设计选择差异，非 bug。

### 2.5 后续考虑

`useLiveActions` 仍使用 `handleEvent` 监听 `live_solidjs:action` 事件。如需统一风格，可改为 `window.addEventListener("phx:live_solidjs:action", ...)`，但属于独立决策。

---

## 三、总结

| 功能 | 完成度 | 主要问题 |
|------|--------|---------|
| `s-once` 后端 | 90% | 缺重连/嵌套测试 |
| `s-once` 前端 | 95% | 实现完善 |
| `useLiveEvent` | ✅ 已重构 | 改为 Phoenix 标准 `phx:` 协议，测试完备 |
