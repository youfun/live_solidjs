# 安装指南

[English](./installation.md) | [中文](./installation_zh.md)

LiveSolidJS 使用 [Vite](https://vitejs.dev/) 处理前端资源和服务端渲染（SSR），提供卓越的开发体验和构建性能。

## 为什么选择 SolidJS？

- **细粒度响应式**：SolidJS 仅更新受影响的 DOM 节点，无虚拟 DOM 开销
- **高性能**：直接编译为优化的 JavaScript，执行速度快
- **热重载**：Vite 提供快速的 HMR（Hot Module Reload）

## 前置要求

- **Node.js** 版本 19 或更高（推荐 20+）
- **Elixir** 1.14+
- **Phoenix** 1.7+ （推荐 1.8+）
- **bun** 1.0+ 或 npm/yarn（推荐使用 bun 以获得更好的性能）

## 安装步骤

### 1. 添加依赖到 `mix.exs`

在你的 Phoenix 项目的 `mix.exs` 中，将 `live_solidjs` 添加到依赖列表：

```elixir
def deps do
  [
    {:live_solidjs, "~> 0.0.1"}
    # ... other dependencies
  ]
end
```

然后运行：
```bash
mix deps.get
```

### 2. 安装 JavaScript 依赖

在项目根目录运行（使用 bun）：

```bash
bun i
```

或使用 npm：
```bash
cd assets && npm install
```

### 3. 配置 Vite（`assets/vite.config.js`）

确保你的 Vite 配置包含 SolidJS 插件：

```javascript
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import liveSolidjsPlugin from "live_solidjs/vite-plugin";

export default defineConfig({
  plugins: [
    solid(),
    liveSolidjsPlugin(),
  ],
  server: {
    middlewareMode: true,
  },
});
```

### 4. 配置 TypeScript（`assets/tsconfig.json`）

确保 JSX 配置正确：

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["js/**/*"],
  "exclude": ["node_modules"]
}
```

### 5. 注册 Hooks（`assets/js/app.js`）

在你的 Phoenix 应用入口文件中注册 LiveSolidJS hooks：

```javascript
import { getHooks } from "live_solidjs";
import components from "./solidjs-components";

let liveSocket = new LiveSocket("/live", Socket, {
  hooks: {
    ...getHooks(components)
  },
  params: { _csrf_token: csrfToken }
});

liveSocket.connect();
window.liveSocket = liveSocket;
```

### 6. 创建组件目录

创建 SolidJS 组件的默认目录：

```bash
mkdir -p assets/solidjs-components
```

### 7. 导出组件（`assets/solidjs-components/index.js`）

创建主导出文件来注册所有组件：

```javascript
// 导入你的组件
import { Counter } from "./counter";
import { UserProfile } from "./user-profile";

// 导出为对象，键是组件名称
export default {
  Counter,
  UserProfile,
  // 添加更多组件...
};
```

## Windows 用户特別说明


### 推荐配置（自动启动 Vite）

最优方案是在 `config/dev.exs` 中配置 `watchers`，这样 `mix phx.server` 时会自动启动 Vite，无需单独打开终端运行：

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  # ... 其他配置
  watchers: [
    # Windows 上：使用 cmd /c 这样可以运行 npm 命令
    cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

或者如果你的项目也支持 macOS/Linux，可以使用条件配置：

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  watchers: [
    # macOS/Linux
    npm: ["run", "dev", cd: Path.expand("../assets", __DIR__)],
    # Windows 替换为：
    # cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

## 配置 Vite 主机地址（可选）

如果需要从其他机器访问开发服务器，在 `config/dev.exs` 中添加：

```elixir
config :live_solidjs, vite_host: "http://localhost:5173"
```

并使用 `--host` 参数启动 Vite：

```bash
npm run dev -- --host
```

## 服务端渲染（SSR）配置

### 启用 SSR

在 `config/config.exs` 中：

```elixir
config :live_solidjs,
  ssr_module: LiveSolidJS.SSR.ViteJS
```

### 创建 SSR 服务器（`assets/js/server.js`）

```javascript
import { getRender } from "live_solidjs/server";
import components from "./solidjs-components";

export const render = getRender(components);
```

详细的 SSR 配置请参考 [SSR 指南](./ssr.md)（如果有的话）。

## 验证安装

1. **推荐方式**：只需启动 Phoenix 服务器了（Vite 会自动启动）：

```bash
mix phx.server
```

Phoenix 会自动启动 Vite 开发服务器（和其他 watchers）。

> ℹ️ 演例项目中的 `config/dev.exs` 已配置好 watchers，无需额外配置。

2. 访问 `http://localhost:4000`

如果能看到页面正确加载，说明恭喜！LiveSolidJS 安装完成。

### 手动启动（可选）

如果你更喜欢在单独的终端中手动启动 Vite，也可以：

```bash
# 终端 1：Phoenix
mix phx.server

# 终端 2：Vite
cd assets && npm run dev
```

但不推荐，一个 `mix phx.server` 命令会更便捷。

## 下一步

现在你已经安装好 LiveSolidJS，接下来可以：

1. 阅读 [快速开始指南](./getting_started_zh.md) 创建你的第一个 SolidJS 组件
2. 查看 [基础用法](./basic_usage_zh.md) 了解常见模式
3. 探索 [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) 项目中的完整示例

## 故障排除

**组件无法加载？**
- 检查组件是否在 `solidjs-components/index.js` 中导出
- 验证 Vite 开发服务器正在运行
- 检查浏览器控制台中的错误信息

**Props 无法更新？**
- 确保使用 `props.field` 访问而不是解构
- 验证 LiveView assigns 正在正确更新

更多帮助请参考 [故障排除指南](./troubleshooting_zh.md)。
