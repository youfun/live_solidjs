# Frequently Asked Questions (FAQ)

[English](./faq.md) | [中文](./faq_zh.md)

## General Questions

### Why Choose LiveSolidJS?

Phoenix LiveView makes it possible to create rich, interactive web applications without writing a lot of JavaScript. But when you need complex client-side functionality, traditional hooks can become difficult to maintain.

LiveSolidJS allows you to create hybrid applications where:
- **Server** maintains session state
- **SolidJS** handles complex client interactions
- **Both ends** communicate seamlessly

### What advantages does SolidJS have over React or Vue?

**Fine-grained reactivity**: SolidJS only updates affected DOM nodes, without a virtual DOM

**High performance**: Compiles directly to optimized JavaScript for fast execution

**Learning curve**: Close to vanilla JavaScript, easy to learn

### Are there special requirements for Windows?

**Yes!** When running this project on Windows, you must start the terminal as **administrator** to support symbolic links (symlink).

```bash
# Run PowerShell or CMD as administrator
mix phx.server
```

## Technical Details

### What is the LiveSolidJS.Encoder protocol?

The `LiveSolidJS.Encoder` protocol safely converts Elixir structs to maps:

**Why it's needed**:
- **Security**: Prevents accidental exposure of sensitive struct fields
- **Performance**: Enables efficient JSON patch diffing
- **Explicit control**: Forces developers to decide what data to send to client

**How to use**:

```elixir
defmodule User do
  @derive LiveSolidJS.Encoder
  defstruct [:name, :email, :age]
end
```

### Why is SSR useful?

SSR (Server-Side Rendering) provides multiple benefits:

1. **Instant rendering**: Components display immediately before JS loads
2. **SEO**: Search engines see full content
3. **Performance**: Reduces client-side computation

**Important notes**:
- SSR only runs during "dead" rendering (no socket)
- Not needed during live navigation
- Can be disabled per component: `s-ssr={false}`

### Can I nest SolidJS components within SolidJS components?

Yes, but with limitations:

1. **In slots from HEEX** (always works)
2. **Standard SolidJS within SolidJS** (always works)

But you cannot place another `<.solid>` component in a slot of a SolidJS component.

### Why is the props access method so important?

In SolidJS, props are automatically reactive through stores. The **key** is to access via the `props` object:

```jsx
// ✅ Correct - Props remain reactive
export function Component(props) {
  return <p>{props.name}</p>;
}

// ❌ Wrong - Props lose reactivity
export function Component({ name }) {
  return <p>{name}</p>;
}
```

### Where should I place SolidJS files?

SolidJS components should be placed in:

1. **Recommended**: `assets/solidjs-components` directory
2. **Optional**: Co-located with LiveView files in `lib/my_app_web`

## Development and Deployment

### How should I use TypeScript?

LiveSolidJS provides full TypeScript support. Configure `tsconfig.json`:

```json
{
  "compilerOptions": {
    "jsx": "preserve",
    "jsxImportSource": "solid-js",
    "target": "ES2020",
    "strict": true
  }
}
```

### What versions of Node.js and Elixir are required?

**Minimum requirements**:
- **Node.js**: 20+ (recommended latest LTS)
- **Elixir**: 1.14+
- **Phoenix**: 1.7+ (recommended 1.8+)

### Can I disable SSR in production?

Yes, by configuring in `config/prod.exs`:

```elixir
config :live_solidjs, ssr: false
```

Or disable per component:

```elixir
<.solid name="Counter" count={@count} s-ssr={false} />
```

## Performance and Best Practices

### How to optimize performance?

1. **Enable code splitting**:

   ```jsx
   import { lazy, Suspense } from "solid-js";

   const HeavyComponent = lazy(() => import("./Heavy"));

   export function App(props) {
     return (
       <Suspense fallback={<p>Loading...</p>}>
         <HeavyComponent />
       </Suspense>
     );
   }
   ```

2. **Use Streams for large lists**:

   ```elixir
   # Server side
   {:ok, stream(socket, :items, large_list)}
   ```

### What if I have many props?

If passing many props, use map expansion:

```elixir
<.solid name="Form" {@form_props} />
```

Or create a struct and implement encoder:

```elixir
defmodule FormProps do
  @derive LiveSolidJS.Encoder
  defstruct [:name, :email, :errors]
end
```

## Getting Help

### I'm having issues, what should I do?

1. **Check the [Troubleshooting Guide](./troubleshooting.md)**
2. **Check the examples in [live_solidjs_examples](../live_solidjs_examples/GEMINI.md)**
3. **Submit an issue on GitHub**
4. **Refer to [SolidJS Documentation](https://www.solidjs.com/)**

### Where to report Bugs?

Report bugs in GitHub Issues, including:
- LiveSolidJS version
- Phoenix/LiveView version
- Node.js version
- Minimal reproduction case
- Error messages and stack traces

## More Resources

- [SolidJS Official Documentation](https://www.solidjs.com/)
- [SolidJS Tutorial](https://www.solidjs.com/tutorial/introduction_basics)
- [Phoenix LiveView Documentation](https://hexdocs.pm/phoenix_live_view/)
- [live_solidjs_examples](../live_solidjs_examples/)
