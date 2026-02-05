# LiveSolidJS 升级计划

> 参考 LiveVue 项目，为 LiveSolidJS 增加缺失功能并优化现有实现

## 📊 功能对比分析

| 功能 | LiveVue | LiveSolidJS | 状态 |
|------|---------|-------------|------|
| 基础组件渲染 | ✅ | ✅ | 已实现 |
| SSR 服务端渲染 | ✅ | ✅ | 已实现 |
| Phoenix Streams 支持 | ✅ | ✅ | 已实现 |
| JSON Patch Props Diffing | ✅ | ❌ | **待实现** |
| `~VUE`/`~SOLID` Sigil | ✅ | ❌ | **待实现** |
| Event Handlers (v-on:*) | ✅ | ❌ | **待实现** |
| useLiveEvent | ✅ | ❌ | **待实现** |
| useEventReply | ✅ | ❌ | **待实现** |
| useLiveNavigation | ✅ | ❌ | **待实现** |
| useLiveConnection | ✅ | ❌ | **待实现** |
| useLiveUpload | ✅ | 部分 | **需完善** |
| useLiveForm | ✅ | ✅ | 已实现 |
| Link 组件 | ✅ | ✅ | 已实现 |
| Slot 互操作 | ✅ | ✅ | 已实现 |
| Igniter 安装器 | ✅ | ❌ | **待实现** |
| 自动组件函数生成 | ✅ (Components.ex) | ❌ | **待实现** |
| Vite 插件 | ✅ | ✅ | 已实现 |
| E2E 测试架构 | ✅ | ❌ | **待实现** |

---

## 🚀 Phase 1: 核心功能增强 (高优先级)

### 1.1 Props Diffing 支持
**目标**: 只发送变更的 props，减少 WebSocket 传输量

**需要修改的文件**:
- `lib/live_solidjs.ex` - 添加 `calculate_props_diff/2` 函数
- `assets/js/live_solidjs/hooks.tsx` - 处理 `data-props-diff` 属性

**实现步骤**:
1. 添加 `v-diff` / `diff` 配置选项 (默认启用)
2. 在 `solid/1` 函数中计算 props 差异
3. 使用 `Jsonpatch` 库生成最小变更
4. 修改前端 hooks 只在初始渲染时发送完整 props

**参考代码**: `live_vue/lib/live_vue.ex#L165-L192`

```elixir
# 需要添加到 mix.exs 依赖
{:jsonpatch, "~> 0.2.0"}
```

---

### 1.2 Event Handlers 支持 (v-on:*)
**目标**: 支持从 Elixir 模板直接绑定 SolidJS 组件事件

**需要修改的文件**:
- `lib/live_solidjs.ex` - 提取 `v-on:*` / `on:*` 属性
- `assets/js/live_solidjs/hooks.tsx` - 解析并绑定事件处理器

**使用示例**:
```elixir
<.solid name="Counter" count={@count} on:increment={JS.push("increment")} />
```

---

### 1.3 `~SOLID` Sigil 支持
**目标**: 允许在 LiveView 中内联 SolidJS 组件代码

**需要添加的文件**:
- `lib/live_solidjs.ex` - 添加 `sigil_SOLID/2` 宏

**使用示例**:
```elixir
~SOLID"""
import { createSignal } from "solid-js"

export default function Counter(props) {
  const [count, setCount] = createSignal(props.count)
  return <button onClick={() => setCount(c => c + 1)}>{count()}</button>
}
"""
```

---

## 🔧 Phase 2: Hooks/Composables 完善 (中优先级)

### 2.1 useLiveEvent Hook
**目标**: 订阅 LiveView 服务器推送的事件

**需要添加的文件**:
- `assets/js/live_solidjs/useLiveEvent.ts`

**API 设计**:
```tsx
import { useLiveEvent } from "live_solidjs"

// 自动管理事件订阅生命周期
useLiveEvent("notification", (data) => {
  console.log("Received:", data)
})
```

**实现要点**:
- 使用 `onMount` 注册事件
- 使用 `onCleanup` 清理事件
- 从 `useLiveSolidJS()` 获取 `handleEvent`/`removeHandleEvent`

---

### 2.2 useEventReply Hook
**目标**: 处理 `pushEvent` 的服务器响应

**需要添加的文件**:
- `assets/js/live_solidjs/useEventReply.ts`

**API 设计**:
```tsx
const { data, isLoading, execute, cancel } = useEventReply<ResponseType>("fetch_data", {
  defaultValue: null,
  updateData: (reply, current) => reply
})

// 执行并获取响应
await execute({ page: 1 })
```

---

### 2.3 useLiveNavigation Hook
**目标**: 提供客户端 LiveView 导航能力

**需要添加的文件**:
- `assets/js/live_solidjs/useLiveNavigation.ts`

**API 设计**:
```tsx
const { patch, navigate } = useLiveNavigation()

// patch 当前 LiveView
patch("/users?page=2")
patch({ page: "2", sort: "name" })

// 导航到新 LiveView
navigate("/dashboard")
```

**实现要点**:
- 需要访问 `liveSocket` 实例
- 需要扩展 `LiveProps` 类型定义

---

### 2.4 useLiveConnection Hook
**目标**: 监控 WebSocket 连接状态

**需要添加的文件**:
- `assets/js/live_solidjs/useLiveConnection.ts`

**API 设计**:
```tsx
const { connectionState, isConnected } = useLiveConnection()

// connectionState: "connecting" | "open" | "closing" | "closed"
// isConnected: boolean (reactive)
```

---

### 2.5 完善 useLiveUpload Hook
**目标**: 提供完整的文件上传集成

**需要修改的文件**:
- `assets/js/live_solidjs/useLiveUpload.ts`

**需要添加的功能**:
- `entries` - 响应式文件列表
- `showFilePicker` - 打开文件选择器
- `addFiles` - 手动添加文件 (拖放支持)
- `submit` - 提交上传
- `cancel` - 取消上传
- `clear` - 清理状态
- `progress` - 总体进度
- `valid` - 验证状态

---

## 📁 Phase 3: 开发体验优化 (中优先级)

### 3.1 自动组件函数生成
**目标**: 自动为 SolidJS 组件生成 Elixir 函数

**需要添加的文件**:
- `lib/live_solidjs/components.ex`

**使用示例**:
```elixir
# 在 LiveView 模块中
use LiveSolidJS.Components, solid_root: ["./assets/js/components"]

# 自动生成 Counter/1, TodoList/1 等函数
def render(assigns) do
  ~H"""
  <.Counter count={@count} />
  """
end
```

---

### 3.2 扩展 Context 以支持 LiveSocket 访问
**目标**: 让 hooks 可以访问完整的 LiveSocket API

**需要修改的文件**:
- `assets/js/live_solidjs/context.tsx`
- `assets/js/live_solidjs/hooks.tsx`
- `assets/js/live_solidjs/index.d.mts`

**扩展 `LiveProps` 类型**:
```typescript
interface LiveProps {
  // 现有...
  pushEvent: ...
  handleEvent: ...
  
  // 新增
  el: HTMLElement
  liveSocket: any // Phoenix LiveSocket 实例
}
```

---

### 3.3 添加更完善的 TypeScript 类型定义
**目标**: 提供完整的 TypeScript 类型支持

**需要修改的文件**:
- `assets/js/live_solidjs/index.d.mts`

**需要导出的类型**:
- `LiveProps`
- `LinkProps`
- `Form`, `FormField`, `FormFieldArray`
- `UseLiveFormReturn`, `UseLiveFormOptions`
- Hook 返回类型

---

## 📚 Phase 4: 文档和测试 (低优先级)

### 4.1 补充文档
**需要添加/更新的文档**:
- `guides/client_api.md` - 客户端 API 参考
- `guides/architecture.md` - 架构说明
- `guides/forms.md` - 表单处理指南
- `guides/testing.md` - 测试指南
- `guides/comparison.md` - 与其他方案对比

### 4.2 E2E 测试架构
**需要添加的结构**:
```
test/e2e/
├── features/
│   ├── basic/
│   │   ├── live.ex
│   │   ├── counter.jsx
│   │   └── basic.spec.js
│   ├── form/
│   ├── stream/
│   └── upload/
├── utils.js
└── test_helper.exs
```

### 4.3 Igniter 安装器
**目标**: 一行命令安装 LiveSolidJS

**需要添加的文件**:
- `lib/mix/tasks/live_solidjs.install.ex`


9. ✅ 扩展 Context

### Sprint 4 (1-2周)
10. ✅ `~SOLID` Sigil
11. ✅ E2E 测试架构
12. ✅ 文档完善

### Sprint 5 (可选)
13. ⬜ Igniter 安装器
14. ⬜ VS Code 扩展 (语法高亮)

---

## 🔄 技术债务清理

1. **统一命名约定**
   - 考虑属性前缀: `s-` vs `solid-` vs 无前缀
   - 参考 Vue 的 `v-component`, `v-ssr`, `v-socket`

2. **优化 Hook 结构**
   - 将 hooks.tsx 拆分为更小的模块
   - 改善错误处理和日志

3. **移除调试日志**
   - `lib/live_solidjs.ex` 中有 `Logger.debug` 调用需要移除或改为可配置

4. **依赖更新**
   - 检查并更新 SolidJS 版本
   - 更新 Vite 配置

---

## 📝 备注

- 所有新增的 hooks 应该有对应的测试文件 (`*.test.tsx`)
- 保持与 LiveVue API 的一致性，便于用户迁移
- 无需考虑向后兼容性
