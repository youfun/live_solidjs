defmodule LiveSolidjsExamplesWeb.CounterDemosLive do
  @moduledoc """
  整合的计数器演示页面，展示两种不同的事件处理方式：
  1. phx-click (LiveView 原生传统方式)
  2. on:* Event Handlers (LiveSolidJS 推荐方式)
  """
  use LiveSolidjsExamplesWeb, :live_view

  def render(assigns) do
    ~H"""
    <.solid 
      name="CounterDemos" 
      count={@count}
      active_tab={@active_tab}
      on:increment={JS.push("increment")}
      on:decrement={JS.push("decrement")}
      on:reset={JS.push("reset")}
      on:change_tab={JS.push("change_tab", value: %{tab: "$event"})}
      socket={@socket}
      ssr={false}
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

  # 处理 phx-click 和 pushEvent 方式的事件
  def handle_event("set_count", %{"value" => number}, socket) when is_integer(number) do
    require Logger
    Logger.info("📊 set_count (integer): #{number}, current: #{socket.assigns.count}")
    {:noreply, assign(socket, :count, number)}
  end

  def handle_event("set_count", %{"value" => number}, socket) when is_binary(number) do
    require Logger
    new_count = String.to_integer(number)
    Logger.info("📊 set_count (string): #{number} -> #{new_count}, current: #{socket.assigns.count}")
    {:noreply, assign(socket, :count, new_count)}
  end

  # 处理 on:* event handlers 方式的事件 (带 amount 参数)
  def handle_event("increment", %{"amount" => amount}, socket) when is_integer(amount) do
    require Logger
    new_count = socket.assigns.count + amount
    Logger.info("➕ increment event received with amount: #{amount}, #{socket.assigns.count} -> #{new_count}")
    {:noreply, assign(socket, :count, new_count)}
  end

  def handle_event("decrement", %{"amount" => amount}, socket) when is_integer(amount) do
    require Logger
    new_count = socket.assigns.count - amount
    Logger.info("➖ decrement event received with amount: #{amount}, #{socket.assigns.count} -> #{new_count}")
    {:noreply, assign(socket, :count, new_count)}
  end

  # 兜底：没有 amount 参数时默认使用 1
  def handle_event("increment", params, socket) do
    require Logger
    Logger.warning("➕ increment without amount, params: #{inspect(params)}, using default 1")
    new_count = socket.assigns.count + 1
    {:noreply, assign(socket, :count, new_count)}
  end

  def handle_event("decrement", params, socket) do
    require Logger
    Logger.warning("➖ decrement without amount, params: #{inspect(params)}, using default 1")
    new_count = socket.assigns.count - 1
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
