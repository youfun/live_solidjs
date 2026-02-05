defmodule LiveSolidjsExamplesWeb.EventHandlerDemoLive do
  @moduledoc """
  演示 on:* Event Handlers 的正确使用方式。
  
  组件通过 props.onIncrement?.() 调用事件处理器，
  触发 JS.push("increment") 发送事件到服务器。
  """
  use LiveSolidjsExamplesWeb, :live_view

  def render(assigns) do
    ~H"""
    <div class="max-w-2xl mx-auto p-6">
      <h1 class="text-2xl font-bold mb-4">on:* Event Handlers 演示</h1>
      
      <p class="text-gray-600 mb-6">
        组件通过调用 <code class="bg-gray-100 px-1 rounded">props.onIncrement?.()</code> 
        来触发服务器事件。这是 on:* 语法的正确使用方式。
      </p>

      <.solid 
        name="EventHandlerDemo" 
        count={@count}
        on:increment={JS.push("increment")}
        on:decrement={JS.push("decrement")}
        on:reset={JS.push("reset")}
        socket={@socket}
      />
      
      <div class="mt-6 p-4 bg-gray-100 rounded-lg">
        <h3 class="font-semibold mb-2">Elixir 代码：</h3>
        <pre class="text-xs bg-white p-3 rounded overflow-x-auto"><code>&lt;.solid 
  name="EventHandlerDemo" 
  count={"@count"}
  on:increment={"JS.push(\"increment\")"}
  on:decrement={"JS.push(\"decrement\")"}
  on:reset={"JS.push(\"reset\")"}
  socket={"@socket"}
/&gt;</code></pre>
      </div>
    </div>
    """
  end

  def mount(_params, _session, socket) do
    {:ok, assign(socket, :count, 0)}
  end

  def handle_event("increment", _params, socket) do
    {:noreply, update(socket, :count, &(&1 + 1))}
  end

  def handle_event("decrement", _params, socket) do
    {:noreply, update(socket, :count, &(&1 - 1))}
  end

  def handle_event("reset", _params, socket) do
    {:noreply, assign(socket, :count, 0)}
  end
end
