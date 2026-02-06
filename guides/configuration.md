# 配置指南

本指南涵盖 LiveSolidJS 中所有可用的配置选项，从基础设置到高级自定义。

## 应用配置

LiveSolidJS 配置在 `config/config.exs` 文件中管理：

```elixir
import Config

config :live_solidjs,
  # SSR 模块选择
  # 开发环境：LiveSolidJS.SSR.ViteJS
  # 生产环境：LiveSolidJS.SSR.ViteJS（仍使用 Vite，但使用预构建的 server bundle）
  ssr_module: nil,

  # 默认 SSR 行为
  # 可以通过组件的 s-ssr={true|false} 覆盖
  ssr: true,

  # Vite 开发服务器 URL
  # 开发环境通常为 http://localhost:5173
  vite_host: nil,

  # SSR 服务器 bundle 路径（相对于 priv 目录）
  # 由 Vite "build-server" 命令创建
  ssr_filepath: "./static/server.mjs"
```

### 环境特定配置

#### 开发环境推荐配置

```elixir
# config/dev.exs
config :live_solidjs,
  ssr_module: LiveSolidJS.SSR.ViteJS,
  vite_host: "http://localhost:5173",
  ssr: true
```

#### 生产环境推荐配置

```elixir
# config/prod.exs
config :live_solidjs,
  ssr_module: LiveSolidJS.SSR.ViteJS,
  ssr: true

# 或者如果你不想使用 SSR
# config :live_solidjs,
#   ssr_module: nil,
#   ssr: false
```

## 组件配置

### 目录结构

默认情况下，SolidJS 组件从以下位置解析：
- `assets/solidjs-components/` - 主 SolidJS 组件目录（推荐）
- `assets/js/solidjs-components/` - 备选位置

### 组件注册

在 `assets/solidjs-components/index.js` 中注册所有组件：

```javascript
// 导入你的组件
import { Counter } from "./counter";
import { UserProfile } from "./user-profile";
import { Form } from "./form";

// 导出为对象，键是组件名称
export default {
  Counter,
  UserProfile,
  Form,
  // 添加更多组件...
};
```

### 组件命名约定

组件通过名称或路径后缀解析：
- `counter.jsx` → 通过 `<.solid name="Counter" />` 访问
- `user-profile.jsx` → 通过 `<.solid name="UserProfile" />` 访问
- `forms/login.jsx` → 通过 `<.solid name="Login" />` 访问

## 开发环境配置

### Vite 配置（`assets/vite.config.js`）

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

### TypeScript 配置（`assets/tsconfig.json`）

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

### Phoenix 开发配置（`config/dev.exs`）

#### Windows 用户（推荐）

使用 `cmd` 配置自动启动 Vite：

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  # ... 其他配置
  watchers: [
    # Windows 上：使用 cmd /c 运行 npm 命令
    cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

然后只需运行：
```bash
mix phx.server  # Vite 会自动启动
```

#### macOS/Linux 用户

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  watchers: [
    npm: ["run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

## 服务端渲染（SSR）配置

LiveSolidJS 在开发和生产环境中提供灵活的 SSR 选项。

### SSR 模块

LiveSolidJS 使用 Vite 进行 SSR 处理，在开发和生产环境中都能工作：

```elixir
# config/dev.exs
config :live_solidjs,
  ssr_module: LiveSolidJS.SSR.ViteJS,
  vite_host: "http://localhost:5173",
  ssr: true
```

在开发环境中，SSR 使用 Vite 的 `ssrLoadModule` 进行高效编译和即时更新。

### SSR 配置

全局或按组件控制 SSR 行为：

```elixir
# 全局 SSR 设置
config :live_solidjs,
  ssr: true,  # 默认启用 SSR
  ssr_filepath: "./static/server.mjs"  # Server bundle 路径
```

### SSR 行为

SSR 的应用方式很智能：
- **运行于**：初始页面加载（dead renders）
- **跳过**：Live 导航和 WebSocket 更新
- **可禁用**：通过 `s-ssr={false}` 按组件禁用

这样你可以获得 SSR 的 SEO 和性能优势，而不会在实时更新期间产生开销。

### 按组件 SSR 控制

覆盖全局设置以应用于特定组件：

```elixir
<!-- 强制启用此组件的 SSR -->
<.solid name="CriticalContent" s-ssr={true} />

<!-- 禁用客户端专用 widget 的 SSR -->
<.solid name="InteractiveChart" s-ssr={false} />

<!-- 使用全局默认值 -->
<.solid name="RegularComponent" />
```

### 创建 SSR 服务器（`assets/js/server.js`）

```javascript
import { getRender } from "live_solidjs/server";
import components from "./solidjs-components";

export const render = getRender(components);
```

## 生产环境 SSR 设置

对于生产部署，你需要 Node.js 20+ 和正确的配置：

1. **在生产环境中安装 Node.js 20+**

2. **配置你的 Dockerfile** 或部署脚本以包含 Node.js

3. **构建 server bundle**：

```bash
# 在你的部署脚本中
cd assets && npm run build-server
```

server bundle 将在 `priv/static/server.mjs` 创建，供 SSR 使用。

## Vite 配置高级选项

### 自定义 Vite 主机

如果需要从其他机器访问开发服务器，在 `config/dev.exs` 中添加：

```elixir
config :live_solidjs, vite_host: "http://192.168.1.100:5173"
```

并使用 `--host` 参数启动 Vite：

```bash
npm run dev -- --host
```

### 路径别名

在 `assets/vite.config.js` 中配置路径别名以简化导入：

```javascript
export default defineConfig({
  resolve: {
    alias: {
      "@": "/js",
      "@components": "/js/solidjs-components",
      "@assets": "/assets"
    }
  },
  // ... 其他配置
});
```

然后在组件中使用：

```jsx
import { Helper } from "@assets/helpers";
import { Card } from "@components/card";
```

## 调试配置

### 启用调试日志

```elixir
config :logger, level: :debug

# 在你的模块中
require Logger
Logger.debug("Props: #{inspect(props)}")
```

### 浏览器开发者工具

使用浏览器的开发者工具来调试：
- 检查网络请求和 WebSocket 通信
- 监控 props 变化
- 查看浏览器控制台错误

## 故障排除配置

### 常见问题

1. **组件未找到**：检查 `solidjs-components/index.js` 中的导入和导出
2. **SSR 错误**：验证 `ssr_module` 和 `vite_host` 配置
3. **TypeScript 错误**：确保正确的 `tsconfig.json` 设置
4. **构建失败**：检查 Vite 配置和入口点
5. **热重载不工作**：检查 Vite 服务器配置和 `vite_host` 设置

### Windows 符号链接问题

如果看到符号链接警告，确保以**管理员身份**运行终端。

## 下一步

配置完成后，探索：
- [快速开始](./getting_started.md) 创建你的第一个组件
- [基础用法](./basic_usage.md) 了解常见模式
- [部署指南](./deployment.md) 准备生产部署
