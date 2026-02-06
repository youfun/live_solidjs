# LiveSolidJS Project Overview

LiveSolidJS is a library that brings the power of **SolidJS** to **Phoenix LiveView**, enabling seamless client-side interactivity with server-side state management. It provides end-to-end reactivity, server-side rendering (SSR), and efficient DOM updates using fine-grained reactivity.

## Core Technologies
- **Backend:** Elixir, Phoenix, Phoenix LiveView
- **Frontend:** SolidJS, TypeScript, Vite, Tailwind CSS
- **Communication:** WebSockets (Phoenix Channels) with JSON Patch for efficient updates
- **Rendering:** Client-side hydration and optional Server-Side Rendering (SSR)
- **Code Style** elixir_agent.md
## Key Concepts

### 1. The `~SOLID` Sigil
Allows defining inline SolidJS components directly within Elixir modules.
```elixir
~SOLID"""
import { createSignal } from "solid-js"
export default function Counter(props) {
  const [count, setCount] = createSignal(props.count || 0)
  return <button onClick={() => setCount(c => c + 1)}>{count()}</button>
}
"""
```

### 2. The `<.solid />` Component
The primary way to render SolidJS components from LiveView templates.
```elixir
<.solid name="MyComponent" prop1={@value} />
```

### 3. Reactive Props (CRITICAL)
Always access props via `props.field` to maintain reactivity. **DO NOT destructure props in the function signature.**
- ✅ `export function Comp(props) { return <div>{props.value}</div> }`
- ❌ `export function Comp({ value }) { return <div>{value}</div> }`

### 4. JSON Patch Updates
LiveSolidJS uses `jsonpatch` to send only the differences in state from the server to the client, minimizing bandwidth and improving performance.

### 5. Phoenix Streams Support
First-class support for Phoenix Streams, allowing efficient real-time list updates without re-rendering the entire list.

## Directory Structure
- `lib/live_solidjs.ex`: Main entry point and `solid` component definition.
- `lib/live_solidjs/`: Core Elixir logic (SSR, Encoder, Slots, Test helpers).
- `assets/js/live_solidjs/`: Client-side library code.
  - `hooks.ts`: Phoenix LiveView hooks implementation (`SolidHook`).
  - `context.tsx`: `useLiveSolidJS` hook providing access to `pushEvent`, `handleEvent`, etc.
  - `useLiveForm.tsx`: Specialized hook for LiveView form integration.
  - `link.tsx`: Client-side navigation component (`Link`).
- `live_solidjs_examples/`: A demo Phoenix application showcasing various features.
- `guides/`: Detailed documentation for installation, SSR, and deployment.

## Building and Running

### Elixir (Library)
- **Install Dependencies:** `mix deps.get`
- **Run Tests:** `mix test`
- **Linting:** `mix credo` or `mix styler`
- **Build Docs:** `mix docs`

### JavaScript (Client Library)
- **Install Dependencies:** `npm install` (in project root)
- **Run Tests:** `npm test` (uses Vitest)
- **Format:** `npm run format` (uses Prettier)

### Example Project (`live_solidjs_examples`)
- **Setup:**
  1. `cd live_solidjs_examples`
  2. `mix deps.get`
  3. `cd assets && npm install`
- **Run:** `mix phx.server`
- **View:** `http://localhost:4000`

## Development Conventions

### Props Handling
- Always use `props.property` to preserve Solid's reactivity.
- For optional props or defaults, use Solid's `mergeProps`.

### Event Handling
- Use `useLiveSolidJS().pushEvent` for imperative event pushing.
- Use `phx-click`, `phx-change`, etc., for declarative event handling on DOM elements.

### SSR Requirements
- Components intended for SSR must avoid direct browser API calls (like `window` or `document`) during the initial render/setup phase. Use `onMount` for side effects.

### Windows Users
Configure watchers in `config/dev.exs` to use `cmd /c` for npm commands to ensure Vite starts correctly with `mix phx.server`.

> 详细的 PowerShell ↔ Bash 等效命令、检测片段与 `watchers` 示例已提取为通用文档：参见 `./guides/shell-commands_zh.md`（单一来源，包含可复制的配置与常见坑）。

---

