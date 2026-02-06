# LiveSolidJS 库 Debug 修复流程说明

本文档详细记录了在开发 `CounterDemos` 组件过程中遇到的问题、调试过程及最终修复方案。此案例可作为后续开发和库 bug 修复的参考。

## 1. 案例背景

我们创建了一个 `CounterDemos` 组件，演示两种事件处理方式：
1. **Tab1**: 传统的 Phoenix LiveView `phx-click` 方式
2. **Tab2**: 新的 SolidJS `on:*` 事件处理器方式

在开发过程中遇到了三个主要问题，涉及类型安全、库的核心 diff 机制以及事件处理器绑定。

---

## 2. 问题一：类型不匹配导致 phx-click 失效

### 现象
Tab1 的计数器按钮点击无效，TypeScript 报错：
```
Type 'number' is not assignable to type 'string'.
```

### 原因分析
HTML 的 `value` 属性只接受字符串类型，但我们在 JSX 中传递了数字：
```tsx
// ❌ 错误代码
<button phx-click="set_count" value={props.count - amount()}>
```
这不仅导致 TypeScript 错误，而且 LiveView 可能无法正确接收非字符串的 value。

### 修复方案
**方案 A (基础修复)**：显式转换为字符串
```tsx
value={String(props.count - amount())}
```

**方案 B (推荐修复)**：使用 `phx-value-*` 属性
这避免了闭包陷阱（见下文），让服务器端处理计算逻辑。
```tsx
// ✅ 前端
<button phx-click="increment_by_amount" phx-value-amount={amount()}>

// ✅ 后端
def handle_event("increment_by_amount", %{"amount" => amount}, socket) do
  {:noreply, update(socket, :count, &(&1 + String.to_integer(amount)))}
end
```

---

## 3. 问题二：LiveSolidJS Props Diff 机制失效

### 现象
服务器端状态正常更新（日志显示 0 -> 1 -> 2），但前端组件一直显示初始值 `10`，不随服务器更新。

### 调试过程
1. **前端日志**：添加 `createEffect(() => console.log(props.count))`，发现只触发一次。
2. **禁用 Diff**：在 `.solid` 组件上设置 `s-diff={false}` 后，更新恢复正常。这证实了问题出在 Diff 机制。
3. **后端日志**：在 `live_solidjs.ex` 的 `calculate_props_diff` 中添加日志，发现：
   ```elixir
   ❌ Diff failed: [%Jsonpatch.Operation.Replace{path: "/count", value: 9}]
   ```
   diff 计算失败，返回了空数组 `[]`，导致前端没有收到任何更新。

### 原因分析
Elixir 的 `Jsonpatch.diff/2` 函数直接返回 **Struct 列表**，而不是 `{:ok, list}` 元组。原代码使用了错误的 `case` 匹配：
```elixir
# ❌ 原代码
case Jsonpatch.diff(prev, curr) do
  {:ok, patches} -> ... # 永远不匹配
  _ -> []               # 总是返回空数组
end
```

### 修复方案
修正 `calculate_props_diff` 函数，直接处理返回列表，并增加对 Struct 格式的支持：

```elixir
defp calculate_props_diff(prev_props, current_props) do
  patches = Jsonpatch.diff(prev_props, current_props)
  Enum.map(patches, &normalize_patch/1)
end

# 新增 Struct 处理
defp normalize_patch(patch) when is_struct(patch) do
  op = patch.__struct__ |> Module.split() |> List.last() |> String.downcase()
  [op, Map.get(patch, :path), Map.get(patch, :value)]
end
```

---

## 4. 问题三：事件处理器 (on:*) 未传递

### 现象
Tab2 的 `onIncrement` 等 props 在组件中为 `undefined`，导致点击无反应。

### 调试过程
1. **前端日志**：在 `hooks.tsx` 中打印解析过程：
   ```javascript
   🎪 Parsed event handler props: {onIncrement: ƒ, ...} // ✅ 解析成功
   🎪 Final props: {..., hasOnIncrement: false}         // ❌ store 中没有
   ```
2. **代码审查**：发现先创建了 store，然后尝试用 `setProps` 设置函数：
   ```javascript
   const [props, setProps] = createStore(initialProps);
   setProps('onIncrement', handler); // ❌ Solid Store 不支持直接设置函数值
   ```

### 原因分析
SolidJS Store 设计用于存储数据状态，对于函数类型的值处理比较特殊。如果在 Store 创建后再通过 `setProps` 添加函数，可能无法正确合并。

### 修复方案
在创建 Store **之前**将事件处理器合并到初始 props 中：

```typescript
// ✅ 修复后
const eventHandlers = parseEventHandlers(...);
const propsWithHandlers = { ...initialProps, ...eventHandlers };
const [props, setProps] = createStore(propsWithHandlers);
```

---

## 5. 调试建议与最佳实践

### 1. 遇到 props 不更新
- 检查组件是否正确使用了 props（避免解构 `const { count } = props`）
- 在组件中添加 `createEffect(() => console.log(props.count))` 确认是否收到更新
- 尝试设置 `s-diff={false}` 排除 Diff 机制问题

### 2. 遇到事件不触发
- 检查 `hooks.tsx` 中的 `parseEventHandlers` 日志
- 确认 props 是否为 `undefined`
- 检查服务器端模板语法是否正确：`on:event_name={JS.push("event_name")}`

### 3. 类型安全
- 尽量使用 TypeScript 接口定义 Props
- 对于 LiveView 交互，优先使用 `phx-value-*` 而不是依赖闭包中的变量

### 4. 调试工具
- **Browser Console**: 检查前端日志
- **Elixir Console**: 检查服务器日志和 Diff 计算结果
- **Jsonpatch**: 注意库版本的行为差异（如返回值格式）
