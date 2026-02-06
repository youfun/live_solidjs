defmodule LiveSolidjsExamplesWeb.NewFeaturesDemo do
  @moduledoc """
  演示 LiveSolidJS 新增功能：
  - Props Diffing (属性差分优化)
  - Event Handlers (s-on:* 事件绑定)
  - useLiveEvent (服务器事件订阅)
  - useEventReply (事件响应处理)
  - useLiveNavigation (客户端导航)
  - useLiveConnection (连接状态监控)
  """
  use LiveSolidjsExamplesWeb, :live_view

  def render(assigns) do
    ~H"""
    <div class="max-w-6xl mx-auto p-6">
      <h1 class="text-3xl font-bold mb-2 text-center">LiveSolidJS 新功能演示</h1>
      <p class="text-gray-600 text-center mb-8">展示最新实现的所有功能</p>

      <.solid 
        name="NewFeaturesDemo" 
        active_tab={@active_tab}
        todos={@todos}
        activity_log={@activity_log}
        counter={@counter}
        socket={@socket}
        s-ssr={true}
      />
    </div>
    """
  end

  def mount(_params, _session, socket) do
    # 每3秒推送一个活动日志
    if connected?(socket) do
      :timer.send_interval(3000, self(), :push_activity)
    end

    socket =
      socket
      |> assign(:active_tab, "todos")
      |> assign(:counter, 0)
      |> assign(:todos, [
        %{id: 1, text: "学习 Props Diffing", completed: false},
        %{id: 2, text: "测试 Event Handlers", completed: false},
        %{id: 3, text: "使用 useLiveEvent", completed: false}
      ])
      |> assign(:activity_log, [])

    {:ok, socket}
  end

  # 切换标签页
  def handle_event("change_tab", %{"tab" => tab}, socket) do
    log_activity(socket, "切换到标签页: #{tab}")
    {:noreply, assign(socket, :active_tab, tab)}
  end

  # 添加 Todo
  def handle_event("add_todo", %{"text" => text}, socket) when text != "" do
    new_todo = %{
      id: :erlang.unique_integer([:positive]),
      text: text,
      completed: false
    }
    todos = socket.assigns.todos ++ [new_todo]
    log_activity(socket, "添加了新任务: #{text}")
    {:noreply, assign(socket, :todos, todos)}
  end

  def handle_event("add_todo", _params, socket), do: {:noreply, socket}

  # 切换 Todo 状态
  def handle_event("toggle_todo", %{"id" => id}, socket) do
    todos = Enum.map(socket.assigns.todos, fn todo ->
      if todo.id == id do
        %{todo | completed: !todo.completed}
      else
        todo
      end
    end)
    
    status = if Enum.find(todos, &(&1.id == id)).completed, do: "完成", else: "未完成"
    log_activity(socket, "更新任务状态为: #{status}")
    {:noreply, assign(socket, :todos, todos)}
  end

  # 删除 Todo
  def handle_event("delete_todo", %{"id" => id}, socket) do
    todo = Enum.find(socket.assigns.todos, &(&1.id == id))
    todos = Enum.reject(socket.assigns.todos, &(&1.id == id))
    log_activity(socket, "删除了任务: #{todo.text}")
    {:noreply, assign(socket, :todos, todos)}
  end

  # 计数器增加
  def handle_event("increment", _params, socket) do
    counter = socket.assigns.counter + 1
    log_activity(socket, "计数器增加到: #{counter}")
    {:noreply, assign(socket, :counter, counter)}
  end

  # 处理 useEventReply 请求
  def handle_event("fetch_data", _params, socket) do
    {:reply, %{message: "来自服务器的实时响应!"}, socket}
  end

  # 定时推送活动日志（演示 useLiveEvent）
  def handle_info(:push_activity, socket) do
    # 推送服务器事件到客户端
    socket = push_event(socket, "server-notification", %{
      message: "服务器定时消息 #{:os.system_time(:second)}",
      type: "info"
    })

    {:noreply, socket}
  end

  # 辅助函数：记录活动
  defp log_activity(socket, message) do
    activity = %{
      id: :erlang.unique_integer([:positive]),
      message: message,
      timestamp: DateTime.utc_now() |> DateTime.to_string()
    }
    
    # 推送到客户端（演示 useLiveEvent）
    push_event(socket, "activity-logged", activity)
  end
end
