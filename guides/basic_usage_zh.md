# 基础用法

[English](./basic_usage.md) | [中文](./basic_usage_zh.md)

本指南涵盖了在 LiveView 中使用 SolidJS 组件的基本模式。

## 组件组织

SolidJS 组件应放在：
- `assets/solidjs-components` 目录（推荐）
- 或与 LiveView 文件共存于 `lib/my_app_web`

## 渲染组件

### 基本语法

在 HEEX 模板中使用 `<.solid>` 组件来渲染 SolidJS 组件：

```elixir
<.solid
  count={@count}
  name="Counter"
/>
```

### 必需属性

| 属性 | 示例 | 描述 |
|------|------|------|
| `name` | `name="Counter"` | 组件名称（组件导出的函数名） |
| 其他属性 | `count={@count}` | 传递给组件的 props |

### 传递 Props

Props 可以按以下方式传递：

```elixir
# 单个 props
<.solid count={@count} max={123} name="Counter" />

# Map 展开
<.solid name="Counter" {@props} />
```

> ⚠️ **关键提示**：在 SolidJS 组件中，必须通过 `props.field` 访问，不要解构！

### 自定义 Structs 作为 Props

当传递自定义 structs 作为 props 时，需要实现 `LiveSolidJS.Encoder` 协议：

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

该协议确保：
- 只有指定的字段被发送到客户端
- 敏感数据不会被意外暴露
- Props 可以高效地进行 diff 处理

## 处理事件

### Phoenix 标准事件

所有标准 Phoenix 事件处理器在 SolidJS 组件中都能工作：
- `phx-click`
- `phx-change`
- `phx-submit`
- 等等

它们会直接推送到 LiveView，就像在 HEEX 组件中一样。

### 使用 useLiveSolidJS Hook

从 SolidJS 组件中访问 LiveView hook 实例：

```jsx
import { useLiveSolidJS } from "live_solidjs";

export function MyComponent(props) {
  const { 
    pushEvent,       // 向 LiveView 发送事件
    handleEvent,     // 监听来自服务器的事件
    upload,          // 上传文件
  } = useLiveSolidJS();

  const handleSave = () => {
    pushEvent("save", { name: props.name });
  };

  // 监听服务器事件
  handleEvent("response", (payload) => {
    console.log("从服务器收到:", payload);
  });

  return <button onClick={handleSave}>Save</button>;
}
```

### LiveView 导航

使用 `Link` 组件进行无刷新导航：

```jsx
import { Link } from "live_solidjs";

export function Navigation(props) {
  return (
    <nav>
      {/* 普通链接（全页加载） */}
      <Link href="/about">About</Link>

      {/* Live patch（更新 params） */}
      <Link patch="/users?sort=name">按名称排序</Link>

      {/* Live navigate（不同 LiveView） */}
      <Link navigate="/dashboard">Dashboard</Link>
    </nav>
  );
}
```

## 插槽支持

SolidJS 组件可以从 LiveView 模板接收 children（插槽）：

```elixir
<.solid name="Card" title="My Card">
  <p>这是卡片内容</p>
</.solid>
```

在组件中使用 `props.children`：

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

## 文件上传

LiveSolidJS 通过 hook 集成了 Phoenix LiveView 的文件上传系统。

### 服务端配置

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

### SolidJS 组件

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
    // upload() 函数会处理文件上传
    upload("documents", files(), () => {
      setFiles([]); // 清空文件列表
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

LiveSolidJS 完全支持 Phoenix LiveView 的 `stream()` 操作，用于高效地处理实时列表更新。

### 为什么使用 Streams？

Streams 理想用于：
- 有许多项的列表，避免在内存中保存所有数据
- 实时数据如聊天消息、通知或实时订阅源

### 服务端配置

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

### SolidJS 组件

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

## 响应式更新

### Props 反应性（最重要！）

在 SolidJS 中，来自 LiveView 的 props 通过 SolidJS stores 自动保持反应性。**关键**是通过 `props.field` 访问数据：

```jsx
// ✅ 正确 - Props 保持反应性
export function UserProfile(props) {
  return (
    <div>
      <h1>{props.name}</h1>
      <p>{props.email}</p>
    </div>
  );
}

// ❌ 错误 - Props 失去反应性
export function UserProfile({ name, email }) {
  return (
    <div>
      <h1>{name}</h1>
      <p>{email}</p>
    </div>
  );
}
```

当 LiveView 更新 assigns 时，SolidJS 会自动更新组件中的 props 值。

## 下一步

现在你已经掌握了基础知识，可以：

1. 探索 [live_solidjs_examples](../live_solidjs_examples/GEMINI.md) 项目中的完整示例
2. 查阅 [FAQ](./faq_zh.md) 了解常见问题和最佳实践
3. 参考 [故障排除](./troubleshooting_zh.md) 解决遇到的问题
4. 学习 [部署指南](./deployment_zh.md) 准备上线
