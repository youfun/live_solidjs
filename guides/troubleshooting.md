# Troubleshooting Guide

[English](./troubleshooting.md) | [中文](./troubleshooting_zh.md)

This guide helps you diagnose and resolve common issues in LiveSolidJS.

> 💡 **Quick Start**
>
> New to LiveSolidJS? Check out [Getting Started](./getting_started.md) for working examples, then see [Basic Usage](./basic_usage.md) for common patterns.

## Component Issues

### Component Not Rendering

**Symptoms**:
- Blank space where component should appear
- No errors in browser console
- Component works in isolation

**Possible causes and solutions**:

1. **Component not exported in `index.js`**

   ```javascript
   // ❌ Wrong
   // assets/solidjs-components/index.js
   // No export of Counter

   // ✅ Correct
   import { Counter } from "./counter";
   export default { Counter };
   ```

2. **Component name case mismatch**

   ```elixir
   # ❌ Wrong - Case doesn't match
   <.solid name="counter" />

   # ✅ Correct - Case sensitive
   <.solid name="Counter" />
   ```

3. **Vite development server not running**

   ```bash
   # Ensure Vite is running
   cd assets && npm run dev
   ```

### Component Displays but Doesn't Update

**Symptoms**:
- Component shows initial state
- Props don't update when server state changes
- No reactivity

**Solutions**:

1. **Ensure access via `props`, don't destructure**

   ```jsx
   // ✅ Correct - Props remain reactive
   export function UserProfile(props) {
     return <h1>{props.name}</h1>;
   }

   // ❌ Wrong - Props lose reactivity
   export function UserProfile({ name }) {
     return <h1>{name}</h1>;
   }
   ```

2. **Verify LiveView assigns are updating**

   ```elixir
   def handle_event("update", _params, socket) do
     IO.inspect(socket.assigns, label: "Before update")
     socket = assign(socket, count: socket.assigns.count + 1)
     IO.inspect(socket.assigns, label: "After update")
     {:noreply, socket}
   end
   ```

## Event Handling Issues

### Events Not Triggering

**Symptoms**:
- Clicking button has no response
- No events reaching LiveView
- No errors in console

**Solutions**:

1. **Check event handler syntax**

   ```jsx
   // ✅ Correct - Using phx-click
   <button phx-click="increment" phx-value-step="1">
     +1
   </button>

   // ✅ Correct - Using useLiveSolidJS
   const { pushEvent } = useLiveSolidJS();
   <button onClick={() => pushEvent("increment", { step: 1 })}>
     +1
   </button>
   ```

2. **Verify LiveView handler exists**

   ```elixir
   # Ensure handler is defined
   def handle_event("increment", %{"step" => step}, socket) do
     {:noreply, assign(socket, count: socket.assigns.count + step)}
   end
   ```

## Build and Development Issues

### Vite Server Won't Start

**Error: `EADDRINUSE: address already in use`**

```bash
# Kill process occupying port 5173
lsof -ti:5173 | xargs kill -9

# Or use different port
npm run dev -- --port 5174
```

**Error: `Module not found`**

```bash
# Clean and reinstall
rm -rf node_modules package-lock.json
npm install  # or bun i
```

### Build Failures

**TypeScript compilation errors**:

```bash
# Check TypeScript version compatibility
npm install typescript@latest
```

**Vite build errors**:

```bash
# Clean Vite cache
rm -rf node_modules/.vite
npm run build
```

### Hot Reloading Not Working

1. **Check Vite configuration**:

   ```javascript
   // vite.config.js
   export default defineConfig({
     server: {
       host: "0.0.0.0",
       port: 5173,
       hmr: true
     }
   });
   ```

2. **Verify file watching configuration**:

   ```elixir
   # config/dev.exs
   config :my_app, MyAppWeb.Endpoint,
     watchers: [
       npm: ["--silent", "run", "dev", cd: Path.expand("../assets", __DIR__)]
     ]
   ```

## Windows Specific Issues

### Symbolic Link Errors

**Symptoms**: Resource loading fails, permission denied

**Solution**:

```bash
# Run PowerShell or CMD as administrator
mix phx.server
```

## Debugging Tips

### Check Component State

1. **Add debug logs**:

   ```jsx
   import { createEffect } from "solid-js";

   export function MyComponent(props) {
     createEffect(() => {
       console.log("Props updated:", props);
     });

     return <div>{props.name}</div>;
   }
   ```

2. **Use browser developer tools**:
   - Check WebSocket messages
   - Monitor network traffic
   - View console errors

### Server-side Debugging

```elixir
def handle_event(event, params, socket) do
  IO.inspect({event, params}, label: "LiveView Event")
  # ... handle event
end
```

## Common Error Messages

### `Cannot read property 'mount' of undefined`

**Cause**: Component resolution failed

**Solution**: Check component name and file path

```javascript
// Debug component resolution
console.log("Component name:", componentName);
console.log("Available components:", Object.keys(components));
```

### `Uncaught TypeError: props is undefined`

**Cause**: Props destructured in function signature

**Solution**:

```jsx
// ❌ Wrong
export function Component({ name }) {
  // props has been destructured, losing reactivity
}

// ✅ Correct
export function Component(props) {
  // Access via props.name, maintaining reactivity
}
```

## Getting Help

### Before Asking

1. **Check browser console for errors**
2. **Verify all configuration steps** (refer to [Installation Guide](./installation.md))
3. **Test with minimal reproduction case**
4. **Check if issue exists in example project**

### Places to Get Help

1. **GitHub Issues**: Report bugs and feature requests
2. **GitHub Discussions**: Ask questions and community help
3. **Elixir Forum**: Discuss Phoenix/Elixir issues
4. **SolidJS Discord**: SolidJS specific questions

### Reporting Bugs

Include:
1. LiveSolidJS version
2. Phoenix/LiveView version
3. Node.js version
4. Minimal reproduction case
5. Error messages and stack traces
6. Browser and operating system information

## Next Steps

- [FAQ](./faq.md) for conceptual questions
- [Basic Usage](./basic_usage.md) for more examples
- [GitHub Issues](https://github.com/your-org/live_solidjs/issues) to report bugs
