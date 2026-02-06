defmodule LiveSolidjsExamplesWeb.CounterDemosLive do
  @moduledoc """
  整合的计数器演示页面，展示两种不同的事件处理方式：
  1. phx-click (LiveView 原生传统方式)
  2. s-on:* Event Handlers (LiveSolidJS 推荐方式)
  """
  use LiveSolidjsExamplesWeb, :live_view

  def render(assigns) do
    ~H"""
    <.solid
      name="CounterDemos"
      count={@count}
      active_tab={@active_tab}
      s-on:increment={JS.push("increment")}
      s-on:decrement={JS.push("decrement")}
      s-on:reset={JS.push("reset")}
      s-on:change_tab={JS.push("change_tab")}
      socket={@socket}
      s-ssr={false}
      s-debug={true}
    />
    """
  end

  def mount(_params, _session, socket) do
    require Logger
    Logger.info("🚀 CounterDemosLive mounted")
    {:ok,
     socket
     |> assign(:count, 10)
     |> assign(:active_tab, "phx-click")
    }
  end

  # 统一参数解析辅助函数
  defp parse_int(val) when is_integer(val), do: val
  defp parse_int(val) when is_binary(val) do
    case Integer.parse(val) do
      {int, _} -> int
      :error -> 0
    end
  end
  defp parse_int(_), do: 0

  # 处理 phx-click 方式的增减事件（使用 phx-value-amount）
  def handle_event("increment_by_amount", %{"amount" => amount}, socket) do
    amount = parse_int(amount)
    new_count = socket.assigns.count + amount
    {:noreply, assign(socket, :count, new_count)}
  end

  def handle_event("decrement_by_amount", %{"amount" => amount}, socket) do
    amount = parse_int(amount)
    new_count = socket.assigns.count - amount
    {:noreply, assign(socket, :count, new_count)}
  end

  # 处理 on:* event handlers 方式的事件
  def handle_event("increment", params, socket) do
    amount = Map.get(params, "amount", 1) |> parse_int()
    # 如果解析结果为0（且原意不是0），说明可能默认值应该是1
    amount = if amount == 0, do: 1, else: amount
    
    new_count = socket.assigns.count + amount
    {:noreply, assign(socket, :count, new_count)}
  end

  def handle_event("decrement", params, socket) do
    amount = Map.get(params, "amount", 1) |> parse_int()
    amount = if amount == 0, do: 1, else: amount

    new_count = socket.assigns.count - amount
    {:noreply, assign(socket, :count, new_count)}
  end

  def handle_event("reset", params, socket) do
    require Logger
    Logger.info("🔄 reset event received, params: #{inspect(params)}, #{socket.assigns.count} -> 0")
    {:noreply, assign(socket, :count, 0)}
  end

  # 处理标签页切换
  def handle_event("change_tab", %{"tab" => tab}, socket) do
    require Logger
    Logger.info("🔀 Tab changed: #{socket.assigns.active_tab} -> #{tab}")
    {:noreply, assign(socket, :active_tab, tab)}
  end

  # 捕获其他事件用于调试
  def handle_event(event_name, params, socket) do
    require Logger
    Logger.warning("⚠️ Unknown event: #{event_name}, params: #{inspect(params)}")
    {:noreply, socket}
  end
end
