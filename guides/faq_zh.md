# 常见问题 (FAQ)

[English](./faq.md) | [中文](./faq_zh.md)

## 一般问题

### 为什么选择 LiveSolidJS？

Phoenix LiveView 使创建丰富的交互式 web 应用成为可能，无需编写大量 JavaScript。但当你需要复杂的客户端功能时，传统的 hooks 可能变得难以维护。

LiveSolidJS 允许你创建混合应用，其中：
- **服务器** 维护会话状态
- **SolidJS** 处理复杂的客户端交互
- **两端** 无缝通信

### SolidJS 相比 React 或 Vue 有什么优势？

**细粒度反应性**：SolidJS 仅更新受影响的 DOM 节点，不需要虚拟 DOM

**高性能**：直接编译为优化的 JavaScript，执行速度快

**学习曲线**：接近 vanilla JavaScript，易于学习

### Windows 上有特殊要求吗？

**是的！** 在 Windows 上运行此项目时，你必须以 **管理员身份** 启动终端以支持符号链接（symlink）。

```bash
# 以管理员身份运行 PowerShell 或 CMD
mix phx.server
```

## 技术细节

### LiveSolidJS 如何工作？

实现相当直接：

1. **渲染**：Phoenix 渲染一个 `<div>` 包含：
   - Props 作为 data attributes
   - Children 作为子元素
   - SSR 内容（如启用）

2. **初始化**：LiveSolidJS hook：
   - 在元素创建时挂载
   - 设置事件处理
   - 注入 hook 供 `useLiveSolidJS` 使用
   - 挂载 SolidJS 组件

3. **更新**：
   - Phoenix 只更新改变的 data attributes
   - Hook 相应地更新组件 props

### 什么是 LiveSolidJS.Encoder 协议？

`LiveSolidJS.Encoder` 协议将 Elixir structs 安全地转换为 maps：

**为什么需要**：
- **安全性**：防止意外暴露敏感的 struct 字段
- **性能**：通过提供一致的数据结构，实现高效的 JSON patch diffing
- **显式控制**：强制开发者有意识地决定向客户端发送什么数据

**如何使用**：

```elixir
defmodule User do
  @derive LiveSolidJS.Encoder
  defstruct [:name, :email, :age]
end
```

### 为什么 SSR 有用？

SSR（服务端渲染）提供多个好处：

1. **即时渲染**：组件在 JS 加载前立即显示
2. **SEO**：搜索引擎看到完整内容
3. **性能**：减少客户端计算

**重要说明**：
- SSR 仅在"dead"渲染期间运行（无 socket）
- 在 live 导航期间不需要
- 可以按组件禁用：`s-ssr={false}`

### 我可以在 SolidJS 组件内嵌套 SolidJS 组件吗？

可以，但有限制。你可以：

1. **在 slot 中放置 HTML**（总是有效的）
2. **从 LiveView 的 HEEX 模板中嵌套 `<.solid>` 组件**（总是有效的）

**但不可以**：
- 在一个 SolidJS 组件的 slot 中放置另一个 `<.solid>` 组件

### Props 访问方式为什么这么重要？

在 SolidJS 中，props 通过 stores 自动保持响应式。**关键** 是通过 `props` 对象访问：

```jsx
// ✅ 正确 - Props 保持响应式
export function Component(props) {
  return <p>{props.name}</p>;
}

// ❌ 错误 - Props 失去响应式
export function Component({ name }) {
  return <p>{name}</p>;
}
```

### 我应该在哪里放置 SolidJS 文件？

SolidJS 组件应放在：

1. **推荐**：`assets/solidjs-components` 目录
2. **可选**：与 LiveView 文件共存于 `lib/my_app_web`

没有配置需要 - 只需将 `.jsx` 文件放在这些位置之一，并在 `solidjs-components/index.js` 中注册即可。

## 开发和部署

### 我应该如何使用 TypeScript？

LiveSolidJS 提供完整的 TypeScript 支持。配置 `tsconfig.json`：

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    "target": "ES2020",
    "strict": true
  }
}
```

### 哪个版本的 Node.js 和 Elixir 是必需的？

**最低要求**：
- **Node.js**：20+ （推荐最新 LTS）
- **Elixir**：1.14+
- **Phoenix**：1.7+（推荐 1.8+）

### 我可以在生产中禁用 SSR 吗？

是的，通过在 `config/prod.exs` 中配置：

```elixir
config :live_solidjs, ssr: false
```

或按组件禁用：

```elixir
<.solid name="Counter" count={@count} s-ssr={false} />
```

## 性能和最佳实践

### 如何优化性能？

1. **启用代码分割**：

   ```jsx
   import { lazy, Suspense } from "solid-js";

   const HeavyComponent = lazy(() => import("./Heavy"));

   export function App(props) {
     return (
       <Suspense fallback={<p>Loading...</p>}>
         <HeavyComponent />
       </Suspense>
     );
   }
   ```

2. **使用 Streams 处理大列表**：

   ```elixir
   # 服务端
   {:ok, stream(socket, :items, large_list)}
   ```

### Props 很多时怎么办？

如果传递许多 props，可以使用 map 展开：

```elixir
<.solid name="Form" {@form_props} />
```

或创建一个 struct 并实现 encoder：

```elixir
defmodule FormProps do
  @derive LiveSolidJS.Encoder
  defstruct [:name, :email, :errors]
end
```

## 获取帮助

### 我遇到问题了，怎么办？

1. **查看 [故障排除指南](./troubleshooting_zh.md)**
2. **检查 [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) 的示例**
3. **在 GitHub 上提交 issue**
4. **参考 [SolidJS 文档](https://www.solidjs.com/)**

### 在哪里报告 Bugs？

在 GitHub Issues 中报告 bugs，包括：
- LiveSolidJS 版本
- Phoenix/LiveView 版本
- Node.js 版本
- 最小化的复现案例
- 错误消息和堆栈跟踪

## 更多资源

- [SolidJS 官方文档](https://www.solidjs.com/)
- [SolidJS 教程](https://www.solidjs.com/tutorial/introduction_basics)
- [Phoenix LiveView 文档](https://hexdocs.pm/phoenix_live_view/)
- [live_solidjs_examples](../live_solidjs_examples/)
