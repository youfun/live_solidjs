# LiveSolidJS Quick Start Guide

## Installation

> Windows / Bash command differences and recommended `watchers` configuration are documented centrally: see [Platform CLI — PowerShell & Bash](./guides/shell-commands.md).

### 1. Add to your Phoenix project's `mix.exs`:

```elixir
def deps do
  [
    {:live_solidjs, "~> 0.0.1"}
  ]
end
```

Run:
```bash
mix deps.get
```

### 2. Add to your Phoenix project's `assets/package.json`:

```json
{
  "dependencies": {
    "live_solidjs": "file:../deps/live_solidjs",
    "solid-js": "^1.8.0"
  },
  "devDependencies": {
    "vite-plugin-solid": "^2.10.2"
  }
}
```

Run:
```bash
cd assets && npm install
```

### 3. Configure Vite (`assets/vite.config.js`):

```javascript
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import liveSolidJSPlugin from "live_solidjs/vite-plugin";

export default defineConfig({
  plugins: [
    solid(),
    liveSolidJSPlugin(),
  ],
  // ... rest of config
});
```

### 4. Update your `assets/tsconfig.json` (if using TypeScript):

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    // ... other options
  }
}
```

### 5. Register hooks in your `assets/js/app.js`:

```javascript
import { getHooks } from "live_solidjs";
import components from "./solidjs-components";

let liveSocket = new LiveSocket("/live", Socket, {
  hooks: {
    ...getHooks(components)
  },
  params: {_csrf_token: csrfToken}
});
```

### 6. Create your components directory:

```bash
mkdir assets/js/solidjs
```

## Creating Your First Component

### 1. Create `assets/js/solidjs/counter.jsx`:

```jsx
import { createSignal } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

export function Counter(props) {
  const [count, setCount] = createSignal(props.initial || 0);
  const { pushEvent } = useLiveSolidJS();

  const increment = () => {
    const newCount = count() + 1;
    setCount(newCount);
    // Optionally sync with server
    pushEvent("counter_updated", { count: newCount });
  };

  return (
    <div class="p-4">
      <p class="text-xl mb-4">Count: {count()}</p>
      <button 
        onClick={increment}
        class="bg-blue-500 text-white px-4 py-2 rounded"
      >
        Increment
      </button>
    </div>
  );
}
```

### 2. Register component in `assets/js/solidjs/index.js`:

```javascript
import { Counter } from "./counter";

export default {
  Counter,
};
```

### 3. Use in your LiveView template:

```elixir
defmodule MyAppWeb.DemoLive do
  use MyAppWeb, :live_view
  import LiveSolidJS

  def render(assigns) do
    ~H"""
    <div>
      <h1>SolidJS Counter Demo</h1>
      <.solid name="Counter" initial={@count} />
    </div>
    """
  end

  def mount(_params, _session, socket) do
    {:ok, assign(socket, count: 0)}
  end

  def handle_event("counter_updated", %{"count" => count}, socket) do
    {:noreply, assign(socket, count: count)}
  end
end
```

## Using LiveView Hooks

### Available hooks via `useLiveSolidJS()`:

```jsx
import { useLiveSolidJS } from "live_solidjs";

export function MyComponent(props) {
  const {
    pushEvent,        // Send event to LiveView
    pushEventTo,      // Send event to specific component
    handleEvent,      // Listen for server events
    removeHandleEvent,// Remove event listener
    upload,           // Upload files
    uploadTo          // Upload files to specific target
  } = useLiveSolidJS();

  // Example: Push event
  const onClick = () => {
    pushEvent("button_clicked", { data: "hello" });
  };

  // Example: Handle server event
  const ref = handleEvent("server_update", (payload) => {
    console.log("Received from server:", payload);
  });

  // Clean up on destroy
  onCleanup(() => {
    removeHandleEvent(ref);
  });

  return <button onClick={onClick}>Click me</button>;
}
```

## Reactive Props

Props from LiveView are automatically reactive through SolidJS stores. **重要**: 必须直接通过 `props` 访问数据，而不是在函数签名中解构，以确保响应式更新正常工作：

```jsx
// ✅ 正确方式 - props 直接访问
export function UserProfile(props) {
  // props.name 是自动响应式的！
  // 当 LiveView 更新 name assign 时，UI 会自动更新
  return (
    <div>
      <h2>{props.name}</h2>
      <p>{props.email}</p>
    </div>
  );
}

// ❌ 错误方式 - 避免在函数签名中解构
// export function UserProfile({ name, email }) { ... }
```

In LiveView:
```elixir
def render(assigns) do
  ~H"""
  <.solid name="UserProfile" name={@user.name} email={@user.email} />
  """
end

def handle_event("update_user", params, socket) do
  # When assigns change, props update automatically in SolidJS!
  {:noreply, assign(socket, user: updated_user)}
end
```

## Using the Link Component

Navigate within LiveView without page reloads:

```jsx
import { Link } from "live_solidjs";

export function Navigation(props) {
  return (
    <nav>
      {/* Regular navigation (full page reload) */}
      <Link href="/about">About</Link>

      {/* Patch - updates params, calls handle_params */}
      <Link patch="/users?sort=name">Sort by Name</Link>

      {/* Navigate - different LiveView, same session */}
      <Link navigate="/dashboard">Dashboard</Link>

      {/* Replace browser history */}
      <Link navigate="/settings" replace={true}>Settings</Link>
    </nav>
  );
}
```

## Working with Slots

Pass content to components as children:

```elixir
<.solid name="Card" title="My Card">
  <p>This is the card content</p>
</.solid>
```

In your component, use the special `children` prop:
```jsx
export function Card(props) {
  // children 包含从 LiveView 模板中传入的内容
  return (
    <div class="card">
      <h3>{props.title}</h3>
      {props.children}
    </div>
  );
}
```

## Server-Side Rendering (SSR)

To enable SSR, configure in your `config/config.exs`:

```elixir
config :live_solidjs,
  ssr_module: LiveSolidJS.SSR.ViteJS  # or LiveSolidJS.SSR.NodeJS
```

Create `assets/js/server.js`:
```javascript
import { getRender } from "live_solidjs/server";
import components from "./solidjs-components";

export const render = getRender(components);
```

## Testing

Use `LiveSolidJS.Test.get_solid/2` to test components:

```elixir
defmodule MyAppWeb.ComponentTest do
  use MyAppWeb.ConnCase
  import LiveSolidJS
  import Phoenix.LiveViewTest
  
  test "renders counter component" do
    html = render_component(fn assigns ->
      ~H"""
      <.solid name="Counter" initial={5} />
      """
    end)
    
    solid = LiveSolidJS.Test.get_solid(html)
    assert solid.component == "Counter"
    assert solid.props["initial"] == 5
  end
end
```

## Common Patterns

### Form Handling with Events

SolidJS 支持两种与 LiveView 通信的模式：

**模式 1：声明式（使用 phx-click 属性）**

最简单，适合直接的 DOM 事件触发：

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

适合复杂逻辑、异步操作或需要手动控制的场景：

```jsx
export function MyForm(props) {
  const { pushEvent } = useLiveSolidJS();
  
  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    pushEvent("form_submit", data);
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input name="username" type="text" />
      <button type="submit">Submit</button>
    </form>
  );
}
```

### Loading States

```jsx
import { createSignal } from "solid-js";

export function DataLoader(props) {
  const [loading, setLoading] = createSignal(false);
  const { pushEvent } = useLiveSolidJS();
  
  const loadData = () => {
    setLoading(true);
    pushEvent("load_data", {}, (reply) => {
      setLoading(false);
    });
  };
  
  return (
    <div>
      {loading() ? (
        <p>Loading...</p>
      ) : (
        <button onClick={loadData}>Load Data</button>
      )}
    </div>
  );
}
```

## Key Differences from React

1. **JSX attributes**: Use `class` instead of `className`
2. **Signals for state**: Use `createSignal()` instead of `useState()`
3. **Props are reactive**: Access via `props.field` not `{ field }` - 必须通过 `props` 对象访问以保持响应式
4. **Fine-grained updates**: Only affected DOM nodes update, no virtual DOM
5. **Effects**: Use `createEffect()` instead of `useEffect()`
6. **Stores**: Use `createStore()` for complex state management
7. **Context**: Use `createContext()` and `useContext()` for provider patterns

## Resources

- [SolidJS Documentation](https://www.solidjs.com/docs/latest)
- [SolidJS Tutorial](https://www.solidjs.com/tutorial/introduction_basics)
- [Phoenix LiveView Guide](https://hexdocs.pm/phoenix_live_view/)
- [LiveSolidJS Examples](https://github.com/your-org/live_phoenix/tree/main/live_solidjs/live_solidjs_examples)
- [LiveSolidJS GEMINI Documentation](./live_solidjs_examples/GEMINI.md) - 详细的组件示例与最佳实践
- [Implementation Summary](./IMPLEMENTATION_SUMMARY.md) - 技术细节与架构说明

## Troubleshooting

**Components not rendering?**
- Check that component is exported in `solidjs-components/index.js`
- Verify hooks are registered in `app.js`
- Check browser console for errors

**Props not updating?**
- ✅ 确保通过 `props.name` 访问响应式数据，而不是在函数签名中解构 `{ name }`
- Check that LiveView assigns are changing
- 验证 LiveView 模板中的属性名称与组件中的 `props` 键匹配

**Streams data not updating?**
- 确保服务端在初始化后过滤掉 stream keys（避免覆盖客户端数据）
- 在客户端使用 `produce()` 和 `applyPatch()` 而不是直接修改数组
- 参考 [Streams Bug Fix](./live_solidjs_examples/GEMINI.md#重要-bug-修复记录) 详细信息

**SSR not working?**
- Verify SSR module is configured in `config.exs`
- Check that `server.js` is properly set up
- Ensure all components are SSR-compatible (避免浏览器 API 调用)

## Next Steps

1. Explore the example components in `assets/copy/solidjs-components/`
2. Read the [SolidJS documentation](https://www.solidjs.com/) for advanced patterns
3. Check out the [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for technical details
