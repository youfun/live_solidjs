# LiveSolidJS Examples

This project demonstrates the integration of SolidJS components with Phoenix LiveView using the `live_solidjs` library.

## About

This examples project showcases various patterns and features of using SolidJS in Phoenix LiveView applications. It was migrated from `live_react_examples` to demonstrate the same functionality using SolidJS's fine-grained reactivity instead of React's virtual DOM.

## Features Demonstrated

- **Basic Components**: Simple SolidJS components rendered in LiveView
- **Props & State**: Passing data from LiveView to SolidJS and managing local state
- **Event Handling**: Communication from SolidJS components back to LiveView
- **Context API**: Using `useLiveSolidJS()` to access LiveView hooks
- **Server-Side Rendering (SSR)**: Components rendered on the server and hydrated on the client
- **Link Component**: Navigation within LiveView using the Link component
- **Slots**: Passing children/slots from LiveView to SolidJS components
- **TypeScript**: Type-safe SolidJS components
- **Lazy Loading**: Code splitting and lazy component loading
- **Forms**: Hybrid forms with LiveView and SolidJS

## Getting Started

### Prerequisites

> For cross-platform CLI equivalences and `watchers` examples (Windows / Bash), see: [Platform CLI — PowerShell & Bash](../guides/shell-commands.md).

- Elixir 1.14+ and Erlang/OTP 25+
- Node.js 18+

### Installation

1. Install Elixir dependencies:
   ```bash
   mix deps.get
   ```

2. Install JavaScript dependencies:
   ```bash
   cd assets && npm install && cd ..
   ```

3. Build assets:
   ```bash
   mix assets.setup
   mix assets.build
   ```

4. Start the Phoenix server:
   ```bash
   mix phx.server
   ```

5. Visit [`localhost:4000`](http://localhost:4000) in your browser.

## Project Structure

```
live_solidjs_examples/
├── assets/
│   ├── solidjs-components/     # SolidJS components
│   │   ├── counter.jsx         # Counter with local state
│   │   ├── context.tsx         # Using LiveView context
│   │   ├── link-example.jsx    # Link component demo
│   │   ├── log-list.jsx        # Real-time list updates
│   │   ├── simple.jsx          # Basic component
│   │   ├── ssr.jsx             # SSR example
│   │   └── ...
│   ├── js/
│   │   ├── app.js              # Main application JS
│   │   └── server.js           # SSR server entry
│   └── css/
│       └── app.css             # Tailwind CSS
├── lib/
│   ├── live_solidjs_examples/
│   │   └── application.ex
│   └── live_solidjs_examples_web/
│       ├── live/               # LiveView modules
│       │   ├── counter.ex      # Counter LiveView
│       │   ├── context.ex      # Context example
│       │   └── ...
│       └── controllers/        # Phoenix controllers
└── priv/
    └── static/                 # Static assets
```

## Example Components

### Simple Component

The most basic example - a SolidJS component rendered in LiveView:

**LiveView:**
```heex
<.solid name="Simple" />
```

**Component (assets/solidjs-components/simple.jsx):**
```jsx
export function Simple({}) {
  return <div>Hello world!</div>;
}
```

### Counter with State

Demonstrates local state management and communication with LiveView:

**LiveView (lib/live_solidjs_examples_web/live/counter.ex):**
```elixir
def render(assigns) do
  ~H"""
  <.solid name="Counter" count={@count} socket={@socket} s-ssr={true} />
  """
end

def handle_event("set_count", %{"value" => number}, socket) do
  {:noreply, assign(socket, :count, String.to_integer(number))}
end
```

**Component (assets/solidjs-components/counter.jsx):**
```jsx
import { createSignal } from "solid-js";

export function Counter({ count }) {
  const [amount, setAmount] = createSignal(1);

  return (
    <div>
      <button phx-click="set_count" value={count - amount()}>
        -{amount()}
      </button>
      <span>{count}</span>
      <button phx-click="set_count" value={count + amount()}>
        +{amount()}
      </button>
      <input
        type="number"
        value={amount()}
        onInput={(e) => setAmount(parseInt(e.target.value))}
      />
    </div>
  );
}
```

### Using Context

Access LiveView hooks from within SolidJS components:

**Component (assets/solidjs-components/context.tsx):**
```jsx
import { createSignal } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

export function Context({ count }) {
  const [amount, setAmount] = createSignal(1);
  const { pushEvent } = useLiveSolidJS();

  return (
    <button onClick={() => pushEvent("set_count", { value: count + amount() })}>
      +{amount()}
    </button>
  );
}
```

### Link Component

Navigate within LiveView without full page reloads:

```jsx
import { Link } from "live_solidjs";

// Traditional navigation (full page reload)
<Link href="/page">Go to page</Link>

// Patch navigation (same LiveView, updates params)
<Link patch="/page?tab=settings">Settings</Link>

// Navigate to different LiveView
<Link navigate="/other-page">Other page</Link>
```

## Key Concepts

### Props Reactivity

Props passed from LiveView are automatically reactive in SolidJS:

```jsx
export function MyComponent({ count }) {
  // count is reactive - component updates when LiveView assigns change
  return <div>Count: {count}</div>;
}
```

### Local State

Use SolidJS signals for component-local state:

```jsx
import { createSignal } from "solid-js";

export function MyComponent() {
  const [value, setValue] = createSignal(0);
  
  return (
    <button onClick={() => setValue(value() + 1)}>
      Clicked {value()} times
    </button>
  );
}
```

### Communication with LiveView

Send events back to LiveView using `phx-click` attributes or the context API:

```jsx
// Method 1: phx-click attribute
<button phx-click="my_event" value="data">Click</button>

// Method 2: Context API
const { pushEvent } = useLiveSolidJS();
<button onClick={() => pushEvent("my_event", { data: "value" })}>
  Click
</button>
```

### Server-Side Rendering

Enable SSR for faster initial page loads:

```elixir
<.solid name="MyComponent" prop="value" s-ssr={true} />
```

## Roadmap

Planned features and priorities for LiveSolidJS Examples and the live_solidjs library:

- useLiveForm — Available (beta) — Bug fixes in progress
  - Description: Hybrid form integration that provides a `useLiveForm` hook and components to bridge client-side input handling with LiveView server-side validation and events (changeset-friendly).
  - Status: Implemented with core features (form helpers, field bindings, basic validation). We're actively fixing bugs and hardening the API; expect iterative releases with improvements.
  - How to follow & help: Try the examples in assets/solidjs-components/ and open issues or PRs for bug reports, feature requests, or patches.


- SSR improvements — Planned
  - Better lifecycle handling, hydration fixes for complex components, and expanded server-side example coverage.

Contributions and feedback welcome — open an issue or PR to suggest features or offer help.

## Migration from React

This project was migrated from `live_react_examples`. See [MIGRATION_NOTES.md](./MIGRATION_NOTES.md) for detailed conversion patterns and differences between React and SolidJS.

## Learn More

- [LiveSolidJS Documentation](../README.md)
- [SolidJS Documentation](https://www.solidjs.com/)
- [Phoenix LiveView Guide](https://hexdocs.pm/phoenix_live_view/)
- [Phoenix Framework](https://www.phoenixframework.org/)

## License

See [LICENSE.md](../LICENSE.md) for details.
