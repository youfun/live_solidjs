# Installation Guide

[English](./installation.md) | [中文](./installation_zh.md)

LiveSolidJS uses [Vite](https://vitejs.dev/) to handle frontend assets and server-side rendering (SSR), providing an excellent development experience and build performance.

## Why Choose SolidJS?

- **Fine-grained Reactivity**: SolidJS only updates affected DOM nodes, without virtual DOM overhead
- **High Performance**: Compiles directly to optimized JavaScript for fast execution
- **Hot Reloading**: Vite provides fast HMR (Hot Module Reload)

## Prerequisites

- **Node.js** version 19 or higher (recommended 20+)
- **Elixir** 1.14+
- **Phoenix** 1.7+ (recommended 1.8+)
- **bun** 1.0+ or npm/yarn (recommended to use bun for better performance)

## Installation Steps

### 1. Add Dependency to `mix.exs`

In your Phoenix project's `mix.exs`, add `live_solidjs` to the dependencies list:

```elixir
def deps do
  [
    {:live_solidjs, "~> 0.0.1"}
    # ... other dependencies
  ]
end
```

Then run:
```bash
mix deps.get
```

### 2. Install JavaScript Dependencies

In the project root directory (using bun):

```bash
bun i
```

Or using npm:
```bash
cd assets && npm install
```

### 3. Configure Vite (`assets/vite.config.js`)

Ensure your Vite configuration includes the SolidJS plugin:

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

### 4. Configure TypeScript (`assets/tsconfig.json`)

Ensure JSX configuration is correct:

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

### 5. Register Hooks (`assets/js/app.js`)

Register LiveSolidJS hooks in your Phoenix application entry file:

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

### 6. Create Components Directory

Create the default directory for SolidJS components:

```bash
mkdir -p assets/solidjs-components
```

### 7. Export Components (`assets/solidjs-components/index.js`)

Create the main export file to register all components:

```javascript
// Import your components
import { Counter } from "./counter";
import { UserProfile } from "./user-profile";

// Export as an object, keys are component names
export default {
  Counter,
  UserProfile,
  // Add more components...
};
```

## Windows Users Special Notes

⚠️ **Important**: When running the project on Windows, please start the terminal as **administrator** to support symbolic links (symlink).

### Recommended Configuration (Auto-start Vite)

The optimal approach is to configure `watchers` in `config/dev.exs`, so Vite will automatically start when running `mix phx.server` without needing to open a separate terminal:

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  # ... other configurations
  watchers: [
    # On Windows: use cmd /c to run npm commands
    cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

Or if your project also supports macOS/Linux, you can use conditional configuration:

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  watchers: [
    # macOS/Linux
    npm: ["run", "dev", cd: Path.expand("../assets", __DIR__)],
    # Windows replacement:
    # cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

## Configure Vite Host Address (Optional)

If you need to access the development server from other machines, add to `config/dev.exs`:

```elixir
config :live_solidjs, vite_host: "http://localhost:5173"
```

And start Vite with the `--host` parameter:

```bash
npm run dev -- --host
```

## Server-Side Rendering (SSR) Configuration

### Enable SSR

In `config/config.exs`:

```elixir
config :live_solidjs,
  ssr_module: LiveSolidJS.SSR.ViteJS
```

### Create SSR Server (`assets/js/server.js`)

```javascript
import { getRender } from "live_solidjs/server";
import components from "./solidjs-components";

export const render = getRender(components);
```

For detailed SSR configuration, please refer to the [SSR Guide](./ssr.md) (if available).

## Verify Installation

1. **Recommended approach**: Just start the Phoenix server (Vite will start automatically):

```bash
mix phx.server
```

Phoenix will automatically start the Vite development server (and other watchers).

> ℹ️ The example project's `config/dev.exs` is already configured with watchers, no additional configuration needed.

2. Visit `http://localhost:4000`

If you can see the page load correctly, congratulations! LiveSolidJS installation is complete.

### Manual Start (Optional)

If you prefer to manually start Vite in a separate terminal, you can:

```bash
# Terminal 1: Phoenix
mix phx.server

# Terminal 2: Vite
cd assets && npm run dev
```

But this is not recommended - one `mix phx.server` command is more convenient.

## Next Steps

Now that you have installed LiveSolidJS, you can:

1. Read the [Getting Started Guide](./getting_started.md) to create your first SolidJS component
2. Check out [Basic Usage](./basic_usage.md) to learn common patterns
3. Explore the complete examples in the [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) project

## Troubleshooting

**Components not loading?**
- Check if the component is exported in `solidjs-components/index.js`
- Verify the Vite development server is running
- Check for errors in the browser console

**Props not updating?**
- Ensure you're accessing via `props.field` rather than destructuring
- Verify LiveView assigns are updating correctly

For more help, please refer to the [Troubleshooting Guide](./troubleshooting.md).
