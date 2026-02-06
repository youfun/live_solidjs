# LiveSolidJS

[English](./README.md) | [中文](./README_zh.md)

为 Phoenix LiveView 带来 SolidJS 的强大功能 - 无缝的客户端交互与服务端状态管理。

SolidJS 为 Phoenix LiveView 提供高效的、细粒度响应式的前端框架集成。

## 核心特性

- ⚡ **端到端响应式** - 基于 JSON Patch 的 Props 差分更新，确保极致的传输效率
- 🔋 **服务端渲染 (SSR)** - 在服务端渲染组件，加快初始页面加载速度，支持首屏样式预加载
- 🎯 **细粒度响应式** - 仅更新受影响的 DOM 节点，无虚拟 DOM 开销
- 🔗 **智能链接组件** - 无全页重载的客户端导航
- 🚀 **卓越的开发体验** - 支持 `~SOLID` Sigil 内联开发，Vite HMR
- 🪝 **丰富的 Hook 库** - 专用的服务器交互 Hook 集：
  - `useLiveEvent()`: 订阅服务器推送的事件
  - `useLiveActions()`: 订阅服务器操作信号
  - `useEventReply()`: 处理 `pushEvent` 响应，支持加载状态与取消
  - `useLiveConnection()`: 响应式监控 WebSocket 连接状态
  - `useLiveNavigation()`: 程序化 LiveView 导航
- 📝 **表单与上传集成** - `useLiveForm()` (支持 liveSubmit) 与 `useLiveUpload()` 无缝集成
- 📡 **Phoenix Streams** - 对实时列表更新的一流支持，通过 `applyPatch` 实现局部 DOM 变更
- 🧱 **性能优化指令** - `s-once` 标记静态属性减少冗余，`s-on:*` 声明式绑定事件处理器
- 📘 **TypeScript 深度集成** - 为所有 Hook 提供严格类型定义，支持泛型响应处理

## 文档

- **[QUICK_START.md](./QUICK_START.md)** - 5 分钟快速开始
- **[指南](/guides/)** - 详细文档
  - [安装指南](./guides/installation_zh.md)
  - [开发指南](./guides/development.md)
  - [部署指南](./guides/deployment_zh.md)
  - [SSR 指南](./guides/ssr.md)
- **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** - 技术架构和内部实现
- **[live_solidjs_examples/GEMINI.md](./live_solidjs_examples/GEMINI.md)** - 全面的组件示例和最佳实践

## 示例

[live_solidjs_examples](./live_solidjs_examples/) 项目包括：

- **基础组件**: `simple.jsx`, `simple-props.jsx`, `ssr.jsx`
- **通信模式**: `counter.jsx`, `context.tsx` (两种通信模式对比)
- **高级功能**: `log-list.jsx`, `flash-sonner.jsx`, `link-example.jsx`, `slot.tsx`
- **现代实践**: `lazy.jsx`, `typescript.tsx`, `switch-language.jsx` (国际化)

每个示例都附有完整的文档，解释 SolidJS 模式和 live_solidjs 集成要点。

## 为什么选择 LiveSolidJS？

Phoenix LiveView 通过服务端渲染的 HTML 和 WebSocket 通信，实现了丰富的实时用户体验。LiveSolidJS 通过添加强大的客户端交互性来扩展这一能力：

### 传统 React 在 LiveView 中的问题
- React 需要虚拟 DOM，增加了复杂性和包大小
- 组件经常不必要地重新渲染，浪费资源
- Props 处理需要仔细优化以保持响应性
- 管理服务端和客户端状态变得复杂

### 为什么 SolidJS 不同

1. **细粒度响应式**：SolidJS 不会重新渲染整个组件树，而是跟踪单个值的变化，只更新受影响的 DOM 节点
2. **无虚拟 DOM**：SolidJS 直接编译为优化的原生 JavaScript，结果是：
   - 更小的包大小（20KB vs 40KB+ for React）
   - 更快的执行速度
   - 在移动设备上更好的性能
3. **响应式 Props**：Props 通过 SolidJS stores 自动响应式，因此组件会立即响应 LiveView 更新，无需手动优化
4. **更好的开发者体验**：更接近原生 JavaScript，抽象层次最小

### 实际应用场景
- **实时仪表板**：更新特定指标而无需重新渲染整个页面
- **协作应用**：显示其他用户的实时更新，开销最小
- **大型列表**：只高效更新已更改的项目
- **交互式表单**：在与服务器同步时提供即时反馈

## 快速开始

查看 [QUICK_START.md](./QUICK_START.md) 获取逐步设置说明。

或者探索 [live_solidjs_examples](./live_solidjs_examples/) 项目来查看实际效果。

## 重要说明

### Props 处理（关键！）
在 SolidJS 组件中访问 props 时，**始终使用 `props.field` 语法**，避免在函数签名中解构：

```jsx
// ✅ 正确 - Props 保持响应式
export function Component(props) {
  return <div>{props.value}</div>;
}

// ❌ 错误 - Props 失去响应式
export function Component({ value }) {
  return <div>{value}</div>;
}
```

更多详情请见 [QUICK_START.md - 响应式 Props](./QUICK_START.md#响应式-props)。

### Windows 用户

**推荐**：在 `config/dev.exs` 中配置 `watchers`，使用 `cmd` 运行 npm 命令，这样 `mix phx.server` 时 Vite 会自动启动：

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  watchers: [
    cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```


```bash
mix phx.server  # Vite 会自动启动
```

更多详情见 [安装指南 - Windows 用户](./guides/installation_zh.md#windows-用户特别说明)。

### Streams 支持
Phoenix Streams 完全支持高效的实时列表更新。实现详情请见 [GEMINI.md - Streams Bug 修复](./live_solidjs_examples/GEMINI.md#重要-bug-修复记录)。

## 贡献

欢迎贡献！请参考 [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) 了解项目架构的技术细节。

## 外部资源

- [Phoenix LiveView 文档](https://hexdocs.pm/phoenix_live_view/)
- [SolidJS 官方文档](https://www.solidjs.com/)
- [SolidJS 教程](https://www.solidjs.com/tutorial/introduction_basics)
- [Vite 文档](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)

## 致谢

灵感来源于以下库：

- [LiveVue](https://github.com/Valian/live_vue) - Vue + LiveView 集成
- [LiveSvelte](https://github.com/woutdp/live_svelte) - Svelte + LiveView 集成
- [LiveReact](https://github.com/mrdotb/live_react) - React + LiveView 集成

## 许可证

MIT 许可证 - 详情见 LICENSE.md
