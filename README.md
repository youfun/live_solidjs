# LiveSolidJS

[English](./README.md) | [中文](./README_zh.md)

Bring the power of SolidJS to Phoenix LiveView - seamless client-side interactivity with server-side state management.

SolidJS provides an efficient, fine-grained reactive frontend framework integration for Phoenix LiveView.

## Key Features

- ⚡ **End-To-End Reactivity** - JSON Patch-based props diffing for ultimate transmission efficiency
- 🔋 **Server-Side Rendering (SSR)** - Fast initial load with full SSR and asset preloading support
- 🎯 **Fine-grained Reactivity** - Only affected DOM nodes update, no virtual DOM overhead
- 🔗 **Smart Link Component** - Client-side navigation without full page reloads
- 🚀 **Amazing DX** - `~SOLID` sigil for inline code, Vite HMR
- 🪝 **Rich Hooks Library** - Specialized hooks for seamless server interaction:
  - `useLiveEvent()`: Subscribe to server-pushed events
  - `useLiveActions()`: Subscribe to server action signals
  - `useEventReply()`: Handle `pushEvent` replies with reactive state & cancellation
  - `useLiveConnection()`: Monitor WebSocket connection status
  - `useLiveNavigation()`: Programmatic LiveView navigation
- 📝 **Form & Upload Integration** - `useLiveForm()` (with liveSubmit) and `useLiveUpload()` for full-stack tasks
- 📡 **Phoenix Streams** - First-class support for real-time lists with efficient DOM patching
- 🧱 **Optimization Directives** - `s-once` for static data optimization and `s-on:*` for declarative events
- 📘 **Strict TypeScript** - Comprehensive type definitions with generic response support

## Documentation

- **[QUICK_START.md](./QUICK_START.md)** - Get started in 5 minutes
- **[Guides](/guides/)** - Detailed documentation
  - [Installation Guide](./guides/installation.md)
  - [Development Guide](./guides/development.md)
  - [Deployment Guide](./guides/deployment.md)
  - [SSR Guide](./guides/ssr.md)
- **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** - Technical architecture and internals
- **[live_solidjs_examples/GEMINI.md](./live_solidjs_examples/GEMINI.md)** - Comprehensive component examples and best practices

## Examples

The [live_solidjs_examples](./live_solidjs_examples/) project includes:

- **Basic Components**: `simple.jsx`, `simple-props.jsx`, `ssr.jsx`
- **Communication Patterns**: `counter.jsx`, `context.tsx` (Two communication modes comparison)
- **Advanced Features**: `log-list.jsx`, `flash-sonner.jsx`, `link-example.jsx`, `slot.tsx`
- **Modern Practices**: `lazy.jsx`, `typescript.tsx`, `switch-language.jsx` (Internationalization)

Each example is fully documented with explanation of SolidJS patterns and live_solidjs integration points.

## Why LiveSolidJS?

Phoenix LiveView enables rich, real-time user experiences with server-rendered HTML and WebSocket communication. LiveSolidJS extends this by adding powerful client-side interactivity:

### The Problem with Traditional React in LiveView
- React requires a virtual DOM, adding complexity and bundle size
- Components often re-render unnecessarily, wasting resources
- Props handling requires careful optimization to maintain reactivity
- Managing both server and client state becomes complicated

### Why SolidJS is Different
1. **Fine-grained Reactivity**: Instead of re-rendering entire component trees, SolidJS tracks individual value changes and updates only the affected DOM nodes
2. **No Virtual DOM**: SolidJS compiles directly to optimized vanilla JavaScript, resulting in:
   - Smaller bundle sizes (20KB vs 40KB+ for React)
   - Faster execution
   - Better performance on mobile devices
3. **Reactive Props**: Props are automatically reactive through SolidJS stores, so components respond instantly to LiveView updates without manual optimization
4. **Better Developer Experience**: Closer to vanilla JavaScript with minimal abstractions


### Real-World Use Cases
- **Real-time Dashboards**: Update specific metrics without re-rendering the entire page
- **Collaborative Apps**: Show live updates from other users with minimal overhead
- **Large Lists**: Efficiently update only the items that changed
- **Interactive Forms**: Provide instant feedback while syncing with the server

## Quick Start

See [QUICK_START.md](./QUICK_START.md) for step-by-step setup instructions.

Or explore the [live_solidjs_examples](./live_solidjs_examples/) project to see it in action.


## Important Notes

### Props Handling (Critical!)
When accessing props in your SolidJS components, **always use `props.field` syntax** and avoid destructuring in the function signature:

```jsx
// ✅ Correct - Props stay reactive
export function Component(props) {
  return <div>{props.value}</div>;
}

// ❌ Wrong - Props lose reactivity
export function Component({ value }) {
  return <div>{value}</div>;
}
```

See [QUICK_START.md - Reactive Props](./QUICK_START.md#reactive-props) for more details.

### Windows Users

**Recommended**: Configure `watchers` in `config/dev.exs` to run npm commands with `cmd`, so Vite will automatically start when running `mix phx.server`:

```elixir
# config/dev.exs
config :my_app, MyAppWeb.Endpoint,
  watchers: [
    cmd: ["/c", "npm", "run", "dev", cd: Path.expand("../assets", __DIR__)]
  ]
```

```bash
mix phx.server  # Vite will automatically start
```

For a comprehensive, cross-platform reference (PowerShell ↔ Bash equivalents, shell-detection snippets and additional `watchers` examples) see: [Platform CLI — PowerShell & Bash](./guides/shell-commands.md).

### Streams Support
Phoenix Streams are fully supported for efficient real-time list updates. See [GEMINI.md - Streams Bug Fix](./live_solidjs_examples/GEMINI.md#important-bug-fix-record) for implementation details.

## Contributing

Contributions are welcome! Please refer to [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for technical details on the project architecture.

## External Resources

- [Phoenix LiveView Documentation](https://hexdocs.pm/phoenix_live_view/)
- [SolidJS Official Docs](https://www.solidjs.com/)
- [SolidJS Tutorial](https://www.solidjs.com/tutorial/introduction_basics)
- [Vite Documentation](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/)

## Credits

Inspired by the following libraries:

- [LiveVue](https://github.com/Valian/live_vue) - Vue + LiveView integration
- [LiveSvelte](https://github.com/woutdp/live_svelte) - Svelte + LiveView integration
- [LiveReact](https://github.com/mrdotb/live_react) - React + LiveView integration

## License

MIT License - See LICENSE.md for details
