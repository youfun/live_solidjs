# Basic Usage

[English](./basic_usage.md) | [中文](./basic_usage_zh.md)

This guide covers the basic patterns for using SolidJS components in LiveView.

## Component Organization

SolidJS components should be placed in:
- `assets/solidjs-components` directory (recommended)
- Or co-located with LiveView files in `lib/my_app_web`

## Rendering Components

### Basic Syntax

Use the `<.solid>` component in HEEX templates to render SolidJS components:

```elixir
<.solid
  count={@count}
  name="Counter"
/>
```

### Required Attributes

| Attribute | Example | Description |
|-----------|---------|-------------|
| `name` | `name="Counter"` | Component name (the function name exported by the component) |
| Other attributes | `count={@count}` | Props passed to the component |

### Passing Props

Props can be passed in the following ways:

```elixir
# Single props
<.solid count={@count} max={123} name="Counter" />

# Map expansion
<.solid name="Counter" {@props} />
```

> ⚠️ **Key Tip**: In SolidJS components, you must access via `props.field`, do not destructure!

### Custom Structs as Props

When passing custom structs as props, you need to implement the `LiveSolidJS.Encoder` protocol:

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

This protocol ensures:
- Only specified fields are sent to the client
- Sensitive data won't be accidentally exposed
- Props can be efficiently diffed

## Handling Events

### Phoenix Standard Events

All standard Phoenix event handlers work in SolidJS components:
- `phx-click`
- `phx-change`
- `phx-submit`
- etc.

They will be pushed directly to LiveView, just like in HEEX components.

### Using useLiveSolidJS Hook

Access the LiveView hook instance from SolidJS components:

```jsx
import { useLiveSolidJS } from "live_solidjs";

export function MyComponent(props) {
  const { 
    pushEvent,       // Send events to LiveView
    handleEvent,     // Listen for events from the server
    upload,          // Upload files
  } = useLiveSolidJS();

  const handleSave = () => {
    pushEvent("save", { name: props.name });
  };

  // Listen for server events
  handleEvent("response", (payload) => {
    console.log("Received from server:", payload);
  });

  return <button onClick={handleSave}>Save</button>;
}
```

### LiveView Navigation

Use the `Link` component for navigation without full page reloads:

```jsx
import { Link } from "live_solidjs";

export function Navigation(props) {
  return (
    <nav>
      {/* Regular link (full page load) */}
      <Link href="/about">About</Link>

      {/* Live patch (update params) */}
      <Link patch="/users?sort=name">Sort by Name</Link>

      {/* Live navigate (different LiveView) */}
      <Link navigate="/dashboard">Dashboard</Link>
    </nav>
  );
}
```

## Slot Support

SolidJS components can receive children (slots) from LiveView templates:

```elixir
<.solid name="Card" title="My Card">
  <p>This is card content</p>
</.solid>
```

Use `props.children` in the component:

```jsx
export function Card(props) {
  return (
    <div class="card">
      <h3>{props.title}</h3>
      {props.children}
    </div>
  );
}
```

## File Upload

LiveSolidJS integrates with Phoenix LiveView's file upload system through hooks.

### Server Configuration

```elixir
defmodule MyAppWeb.UploadLive do
  use MyAppWeb, :live_view

  def mount(_params, _session, socket) do
    {:ok,
     socket
     |> assign(:uploaded_files, [])
     |> allow_upload(:documents,
       accept: ~w(.pdf .txt .jpg .png),
       max_entries: 3,
       max_file_size: 5_000_000,
       auto_upload: true
     )}
  end

  def handle_event("save", _params, socket) do
    uploaded_files =
      consume_uploaded_entries(socket, :documents, fn %{path: path}, entry ->
        dest = Path.join("uploads", entry.client_name)
        File.cp!(path, dest)
        {:ok, %{name: entry.client_name, size: entry.client_size}}
      end)

    {:noreply, update(socket, :uploaded_files, &(&1 ++ uploaded_files))}
  end

  def render(assigns) do
    ~H"""
    <.solid upload={@uploads.documents} name="FileUploader" />
    """
  end
end
```

### SolidJS Component

```jsx
import { useLiveSolidJS } from "live_solidjs";
import { createSignal, For } from "solid-js";

export function FileUploader(props) {
  const { upload } = useLiveSolidJS();
  const [files, setFiles] = createSignal([]);

  const handleFileChange = (e) => {
    const fileList = e.target.files;
    setFiles(Array.from(fileList));
  };

  const handleUpload = () => {
    // The upload() function handles file uploading
    upload("documents", files(), () => {
      setFiles([]); // Clear file list
    });
  };

  return (
    <div class="upload-container">
      <input type="file" onChange={handleFileChange} multiple />
      <button onClick={handleUpload}>Upload</button>
      
      <ul>
        <For each={files()}>
          {(file) => <li>{file.name}</li>}
        </For>
      </ul>
    </div>
  );
}
```

## Phoenix Streams

LiveSolidJS fully supports Phoenix LiveView's `stream()` operations for efficient real-time list updates.

### Why Use Streams?

Streams are ideal for:
- Lists with many items, avoiding keeping all data in memory
- Real-time data like chat messages, notifications, or live feeds

### Server Configuration

```elixir
defmodule MyAppWeb.ItemsLive do
  use MyAppWeb, :live_view

  def render(assigns) do
    ~H"""
    <.solid items={@streams.items} name="ItemList" />
    """
  end

  def mount(_params, _session, socket) do
    items = [
      %{id: 1, name: "Item 1"},
      %{id: 2, name: "Item 2"},
      %{id: 3, name: "Item 3"}
    ]

    {:ok, stream(socket, :items, items)}
  end

  def handle_event("add_item", %{"name" => name}, socket) do
    new_item = %{id: Enum.random(1..1000), name: name}
    {:noreply, stream_insert(socket, :items, new_item)}
  end

  def handle_event("remove_item", %{"id" => id}, socket) do
    {:noreply, stream_delete_by_dom_id(socket, :items, "item-#{id}")}
  end
end
```

### SolidJS Component

```jsx
import { useLiveSolidJS } from "live_solidjs";
import { createSignal, For } from "solid-js";

export function ItemList(props) {
  const { pushEvent } = useLiveSolidJS();
  const [newName, setNewName] = createSignal("");

  const addItem = () => {
    if (newName()) {
      pushEvent("add_item", { name: newName() });
      setNewName("");
    }
  };

  return (
    <div>
      <input
        value={newName()}
        onInput={(e) => setNewName(e.currentTarget.value)}
        placeholder="Item name"
      />
      <button onClick={addItem}>Add Item</button>

      <ul>
        <For each={props.items}>
          {(item) => (
            <li>
              <span>{item.name}</span>
              <button
                onClick={() => pushEvent("remove_item", { id: item.id })}
              >
                Remove
              </button>
            </li>
          )}
        </For>
      </ul>

      {props.items.length === 0 && <p>No items yet.</p>}
    </div>
  );
}
```

### Stream Operations

All Phoenix stream operations can be used seamlessly:

```elixir
# Add at specific position
stream_insert(socket, :items, new_item, at: 0)

# Add multiple and limit quantity
stream(socket, :items, new_items, at: -1, limit: -5)

# Reset entire stream
stream(socket, :items, new_items, reset: true)

# Delete by DOM ID
stream_delete_by_dom_id(socket, :items, "item-#{id}")
```

## Dead Views vs Live Views

Components can be used in two contexts:
- **Live Views**: Full reactivity via WebSocket
- **Dead Views**: Static rendering, no reactivity

## Reactive Updates

### Props Reactivity (Most Important!)

In SolidJS, props from LiveView are automatically reactive through SolidJS stores. The **key** is to access data via `props.field`:

```jsx
// ✅ Correct - Props remain reactive
export function UserProfile(props) {
  return (
    <div>
      <h1>{props.name}</h1>
      <p>{props.email}</p>
    </div>
  );
}

// ❌ Wrong - Props lose reactivity
export function UserProfile({ name, email }) {
  return (
    <div>
      <h1>{name}</h1>
      <p>{email}</p>
    </div>
  );
}
```

When LiveView updates assigns, SolidJS will automatically update the props values in the component.

## Next Steps

Now that you've mastered the basics, you can:

1. Explore the complete examples in the [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) project
2. Refer to [FAQ](./faq.md) for common questions and best practices
3. Check out [Troubleshooting](./troubleshooting.md) to solve encountered problems
4. Learn the [Deployment Guide](./deployment.md) to prepare for production
