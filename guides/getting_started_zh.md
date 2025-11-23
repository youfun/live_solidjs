# 快速开始

[English](./getting_started.md) | [中文](./getting_started_zh.md)

1. 向 mix.exs 添加依赖：
   - 在 `deps` 函数中，添加：`{:live_solidjs, "~> 0.0.1"}`
2. 运行 `mix deps.get`
3. 查看 README 了解用法示例和其他配置。

这提供了最小的快速开始来验证文档构建是否成功。

现在你已经安装好 LiveSolidJS，让我们创建第一个 SolidJS 组件并将其集成到 LiveView 中。

## 创建第一个组件

让我们创建一个简单的计数器组件，演示 SolidJS 和 LiveView 之间的响应性。

### 1. 创建 `assets/solidjs-components/counter.jsx`

```jsx
import { createSignal } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

export function Counter(props) {
  // ✅ 重要：通过 props.initial 访问，保持响应式
  const [count, setCount] = createSignal(props.initial || 0);
  const { pushEvent } = useLiveSolidJS();

  const increment = () => {
    const newCount = count() + 1;
    setCount(newCount);
    // 将更新发送到 LiveView
    pushEvent("increment", { count: newCount });
  };

  return (
    <div class="p-4">
      <p class="text-xl font-bold">Count: {count()}</p>
      <button
        onClick={increment}
        class="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        Increment
      </button>
    </div>
  );
}
```

**关键要点：**
- 使用 `props.initial` 而不是解构 `{ initial }`，以保持响应式
- `useLiveSolidJS()` 提供 `pushEvent` 用于与 LiveView 通信
- `createSignal` 用于本地状态管理

### 2. 在 `assets/solidjs-components/index.js` 中注册

```javascript
import { Counter } from "./counter";

export default {
  Counter,
};
```

### 3. 创建 LiveView（`lib/my_app_web/live/counter_live.ex`）

```elixir
defmodule MyAppWeb.CounterLive do
  use MyAppWeb, :live_view

  def render(assigns) do
    ~H"""
    <div class="max-w-sm mx-auto mt-8 p-6 bg-white rounded-lg shadow">
      <h1 class="text-2xl font-bold mb-4">Counter Demo</h1>
      <.solid name="Counter" initial={@count} />
    </div>
    """
  end

  def mount(_params, _session, socket) do
    {:ok, assign(socket, count: 0)}
  end

  def handle_event("increment", %{"count" => new_count}, socket) do
    # 更新服务端状态
    {:noreply, assign(socket, count: new_count)}
  end
end
```

### 4. 添加路由（`lib/my_app_web/router.ex`）

```elixir
scope "/", MyAppWeb do
  pipe_through :browser

  live "/counter", CounterLive
end
```

### 5. 启动并测试

在项目根目录运行：
```bash
# 终端 1：Phoenix 服务器
mix phx.server

# 终端 2：Vite 开发服务器
cd assets && npm run dev
```

访问 `http://localhost:4000/counter` 查看你的计数器！

## 理解通信流程

```
LiveView (Elixir)         <---WebSocket----->     SolidJS (JavaScript)
┌─────────────────┐                              ┌──────────────────┐
│   @count: 5     │──────── props ──────>       │  count: Signal   │
└────────┬────────┘                              └────────┬─────────┘
         │                                                 │
         │                                          onClick →
         │<─────── pushEvent("increment") ─────────┘
         │
    handle_event
         │
         v
  assign(socket, count: 6)
         │
    重新渲染
         │
         └──────── props ──────> 自动更新
```

## 深入理解关键概念

### Props 访问方式（最重要！）

在 SolidJS 中，**必须** 通过 `props` 对象访问来自 LiveView 的数据，以保持响应式：

```jsx
// ✅ 正确 - Props 保持响应式
export function UserProfile(props) {
  return <h1>{props.name}</h1>;
}

// ❌ 错误 - 失去响应式
export function UserProfile({ name }) {
  return <h1>{name}</h1>;
}
```

### 两种通信模式

**模式 1：声明式（使用 phx-click）**

最简单，适合直接 DOM 事件：

```jsx
export function Counter(props) {
  return (
    <div>
      <p>Count: {props.count}</p>
      <button phx-click="increment" phx-value-step="1">
        Increment
      </button>
    </div>
  );
}
```

**模式 2：命令式（使用 useLiveSolidJS hook）**

适合复杂逻辑和异步操作：

```jsx
export function MyComponent(props) {
  const { pushEvent } = useLiveSolidJS();

  const handleAsyncAction = async () => {
    const result = await fetch("/api/data");
    const data = await result.json();
    // 完成异步操作后发送事件
    pushEvent("async_complete", { data });
  };

  return <button onClick={handleAsyncAction}>Process</button>;
}
```

## 自定义 Structs 作为 Props

如果你需要传递自定义 Elixir structs，需要实现 `LiveSolidJS.Encoder` 协议：

```elixir
defmodule User do
  @derive LiveSolidJS.Encoder
  defstruct [:name, :email, :age]
end

# 在 LiveView 中使用
def render(assigns) do
  ~H"""
  <.solid name="UserProfile" user={@user} />
  """
end
```

这确保：
- 只有指定的字段被发送到客户端
- 敏感数据不会被意外暴露
- Props 可以高效地进行 diff

## 下一步

现在你已经创建了第一个 SolidJS 组件，可以：

1. 查看 [基础用法](./basic_usage_zh.md) 学习更多模式
2. 探索 [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) 项目中的完整示例
3. 学习 [文件上传](./basic_usage_zh.md#文件上传) 和 [Streams](./basic_usage_zh.md#phoenix-streams) 功能
4. 查看 [常见问题](./faq_zh.md) 了解常见的最佳实践

## 常见问题

**Props 不更新？**
- 确保使用 `props.field` 访问，不要解构
- 验证 LiveView 的 assign 正在更改

**组件未显示？**
- 检查组件是否在 `index.js` 中导出
- 验证浏览器控制台中是否有错误
- 确保 Vite 开发服务器正在运行

更多帮助请查看 [故障排除指南](./troubleshooting_zh.md)。
