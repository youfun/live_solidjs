# 故障排除指南

[English](./troubleshooting.md) | [中文](./troubleshooting_zh.md)

本指南帮助你诊断和解决 LiveSolidJS 中的常见问题。

> 💡 **快速开始**
>
> 初次使用 LiveSolidJS？从 [快速开始](./getting_started_zh.md) 查看可工作的示例，然后查看 [基础用法](./basic_usage_zh.md) 了解常见模式。

## 组件问题

### 组件无法渲染

**症状**：
- 组件应该出现的地方是空白
- 浏览器控制台无错误
- 组件在隔离环境中可以工作

**可能的原因和解决方案**：

1. **组件未在 `index.js` 中导出**

   ```javascript
   // ❌ 错误
   // assets/solidjs-components/index.js
   // 没有导出 Counter

   // ✅ 正确
   import { Counter } from "./counter";
   export default { Counter };
   ```

2. **组件名称大小写不匹配**

   ```elixir
   # ❌ 错误 - 大小写不对
   <.solid name="counter" />

   # ✅ 正确 - 大小写敏感
   <.solid name="Counter" />
   ```

3. **Vite 开发服务器未运行**

   ```bash
   # 确保 Vite 正在运行
   cd assets && npm run dev
   ```

### 组件显示但不更新

**症状**：
- 组件显示初始状态
- 当服务器状态变化时 props 不会更新
- 没有反应性

**解决方案**：

1. **确保通过 `props` 访问，不要解构**

   ```jsx
   // ✅ 正确 - Props 保持响应式
   export function UserProfile(props) {
     return <h1>{props.name}</h1>;
   }

   // ❌ 错误 - Props 失去响应式
   export function UserProfile({ name }) {
     return <h1>{name}</h1>;
   }
   ```

2. **验证 LiveView assigns 正在更新**

   ```elixir
   def handle_event("update", _params, socket) do
     IO.inspect(socket.assigns, label: "Before update")
     socket = assign(socket, count: socket.assigns.count + 1)
     IO.inspect(socket.assigns, label: "After update")
     {:noreply, socket}
   end
   ```

## 事件处理问题

### 事件无法触发

**症状**：
- 点击按钮无响应
- 没有事件到达 LiveView
- 控制台无错误

**解决方案**：

1. **检查事件处理器语法**

   ```jsx
   // ✅ 正确 - 使用 phx-click
   <button phx-click="increment" phx-value-step="1">
     +1
   </button>

   // ✅ 正确 - 使用 useLiveSolidJS
   const { pushEvent } = useLiveSolidJS();
   <button onClick={() => pushEvent("increment", { step: 1 })}>
     +1
   </button>
   ```

2. **验证 LiveView 处理器存在**

   ```elixir
   # 确保处理器已定义
   def handle_event("increment", %{"step" => step}, socket) do
     {:noreply, assign(socket, count: socket.assigns.count + step)}
   end
   ```

## 构建和开发问题

### Vite 服务器无法启动

**错误：`EADDRINUSE: address already in use`**

```bash
# 杀死占用端口 5173 的进程
lsof -ti:5173 | xargs kill -9

# 或使用不同端口
npm run dev -- --port 5174
```

**错误：`Module not found`**

```bash
# 清理并重新安装
rm -rf node_modules package-lock.json
npm install  # 或 bun i
```

### 构建失败

**TypeScript 编译错误**：

```bash
# 检查 TypeScript 版本兼容性
npm install typescript@latest
```

**Vite 构建错误**：

```bash
# 清理 Vite 缓存
rm -rf node_modules/.vite
npm run build
```

### 热重载不工作

1. **检查 Vite 配置**：

   ```javascript
   // vite.config.js
   export default defineConfig({
     server: {
       host: "0.0.0.0",
       port: 5173,
       hmr: true
     }
   });
   ```

2. **验证文件监听配置**：

   ```elixir
   # config/dev.exs
   config :my_app, MyAppWeb.Endpoint,
     watchers: [
       npm: ["--silent", "run", "dev", cd: Path.expand("../assets", __DIR__)]
     ]
   ```

## Windows 特定问题

### 符号链接错误

**症状**：资源加载失败，权限被拒绝

**解决方案**：

```bash
# 以管理员身份运行 PowerShell 或 CMD
mix phx.server
```

## 调试技巧

### 检查组件状态

1. **添加调试日志**：

   ```jsx
   import { createEffect } from "solid-js";

   export function MyComponent(props) {
     createEffect(() => {
       console.log("Props updated:", props);
     });

     return <div>{props.name}</div>;
   }
   ```

2. **使用浏览器开发者工具**：
   - 检查 WebSocket 消息
   - 监控网络流量
   - 查看 console 错误

### 服务端调试

```elixir
def handle_event(event, params, socket) do
  IO.inspect({event, params}, label: "LiveView Event")
  # ... 处理事件
end
```

## 常见错误消息

### `Cannot read property 'mount' of undefined`

**原因**：组件解析失败

**解决**：检查组件名称和文件路径

```javascript
// 调试组件解析
console.log("Component name:", componentName);
console.log("Available components:", Object.keys(components));
```

### `Uncaught TypeError: props is undefined`

**原因**：在函数签名中解构了 props

**解决**：

```jsx
// ❌ 错误
export function Component({ name }) {
  // props 已被解构，失去响应式
}

// ✅ 正确
export function Component(props) {
  // 通过 props.name 访问，保持响应式
}
```

## 获取帮助

### 在提问前

1. **检查浏览器控制台是否有错误**
2. **验证所有配置步骤**（参考 [安装指南](./installation_zh.md)）
3. **使用最小化的复现案例进行测试**
4. **检查问题是否存在于示例项目中**

### 获取帮助的地方

1. **GitHub Issues**：报告 bugs 和功能请求
2. **GitHub Discussions**：提问和社区帮助
3. **Elixir Forum**：讨论 Phoenix/Elixir 问题
4. **SolidJS Discord**：SolidJS 特定问题

### 报告 Bugs

包括：
1. LiveSolidJS 版本
2. Phoenix/LiveView 版本
3. Node.js 版本
4. 最小化的复现案例
5. 错误消息和堆栈跟踪
6. 浏览器和操作系统信息

## 下一步

- [FAQ](./faq_zh.md) 了解概念问题
- [基础用法](./basic_usage_zh.md) 获得更多示例
- [GitHub Issues](https://github.com/your-org/live_solidjs/issues) 报告 bugs
