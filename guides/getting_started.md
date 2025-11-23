# Getting Started

[English](./getting_started.md) | [中文](./getting_started_zh.md)

1. Add the dependency to your mix.exs:
   - In the `deps` function, add: `{:live_solidjs, "~> 0.0.1"}`
2. Run `mix deps.get`
3. Check README for usage examples and additional configuration.

This provides a minimal quick start to verify documentation builds successfully.

Now that you have installed LiveSolidJS, let's create your first SolidJS component and integrate it with LiveView.

## Creating Your First Component

Let's create a simple counter component to demonstrate reactivity between SolidJS and LiveView.

### 1. Create `assets/solidjs-components/counter.jsx`

```jsx
import { createSignal } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

export function Counter(props) {
  // ✅ Important: Access via props.initial to maintain reactivity
  const [count, setCount] = createSignal(props.initial || 0);
  const { pushEvent } = useLiveSolidJS();

  const increment = () => {
    const newCount = count() + 1;
    setCount(newCount);
    // Send update to LiveView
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

**Key Points:**
- Use `props.initial` instead of destructuring `{ initial }` to maintain reactivity
- `useLiveSolidJS()` provides `pushEvent` for communication with LiveView
- `createSignal` for local state management

### 2. Register in `assets/solidjs-components/index.js`

```javascript
import { Counter } from "./counter";

export default {
  Counter,
};
```

### 3. Create LiveView (`lib/my_app_web/live/counter_live.ex`)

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
    # Update server state
    {:noreply, assign(socket, count: new_count)}
  end
end
```

### 4. Add Route (`lib/my_app_web/router.ex`)

```elixir
scope "/", MyAppWeb do
  pipe_through :browser

  live "/counter", CounterLive
end
```

### 5. Start and Test

In the project root directory, run:
```bash
# Terminal 1: Phoenix server
mix phx.server

# Terminal 2: Vite development server
cd assets && npm run dev
```

Visit `http://localhost:4000/counter` to see your counter!

## Understanding the Communication Flow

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
    Re-render
         │
         └──────── props ──────> Auto-update
```

## Deep Dive into Key Concepts

### Props Access Method (Most Important!)

In SolidJS, you **must** access data from LiveView through the `props` object to maintain reactivity:

```jsx
// ✅ Correct - Props remain reactive
export function UserProfile(props) {
  return <h1>{props.name}</h1>;
}

// ❌ Wrong - Lose reactivity
export function UserProfile({ name }) {
  return <h1>{name}</h1>;
}
```

### Two Communication Modes

**Mode 1: Declarative (using phx-click)**

Simplest, suitable for direct DOM events:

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

**Mode 2: Imperative (using useLiveSolidJS hook)**

Suitable for complex logic and asynchronous operations:

```jsx
export function MyComponent(props) {
  const { pushEvent } = useLiveSolidJS();

  const handleAsyncAction = async () => {
    const result = await fetch("/api/data");
    const data = await result.json();
    // Send event after completing async operation
    pushEvent("async_complete", { data });
  };

  return <button onClick={handleAsyncAction}>Process</button>;
}
```

## Custom Structs as Props

If you need to pass custom Elixir structs, you need to implement the `LiveSolidJS.Encoder` protocol:

```elixir
defmodule User do
  @derive LiveSolidJS.Encoder
  defstruct [:name, :email, :age]
end

# Use in LiveView
def render(assigns) do
  ~H"""
  <.solid name="UserProfile" user={@user} />
  """
end
```

This ensures:
- Only specified fields are sent to the client
- Sensitive data won't be accidentally exposed
- Props can be efficiently diffed

## Next Steps

Now that you've created your first SolidJS component, you can:

1. Check out [Basic Usage](./basic_usage.md) to learn more patterns
2. Explore the complete examples in the [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) project
3. Learn about [File Upload](./basic_usage.md#file-upload) and [Streams](./basic_usage.md#phoenix-streams) features
4. Check out [FAQ](./faq.md) for common best practices

## Frequently Asked Questions

**Props not updating?**
- Ensure you're accessing via `props.field`, not destructuring
- Verify the LiveView assign is changing

**Component not showing?**
- Check if the component is exported in `index.js`
- Verify there are no errors in the browser console
- Ensure the Vite development server is running

For more help, please check the [Troubleshooting Guide](./troubleshooting.md).
