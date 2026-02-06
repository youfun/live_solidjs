defmodule LiveSolidjsExamplesWeb.LiveSlot do
  use LiveSolidjsExamplesWeb, :live_view

  def render(assigns) do
    ~H"""
    <h1 class="flex justify-center mb-10 font-bold">Slot & Layout Demo</h1>
    <.solid name="Slot" socket={@socket} s-ssr={true}>
      <:header>
        <div class="bg-blue-100 p-2 rounded mb-2">
          <strong>Header Slot:</strong> This is the top section
        </div>
      </:header>

      <div class="p-4 border border-dashed border-gray-400">
        <strong>Default Slot:</strong> button component passed as a slot and rendered
        <div class="mt-2">
          <.button class="cursor-pointer">
            Interactive Phoenix Button
          </.button>
        </div>
      </div>

      <:footer>
        <div class="bg-gray-100 p-2 rounded mt-2 text-sm text-gray-600">
          <strong>Footer Slot:</strong> 2026 LiveSolidJS Demo
        </div>
      </:footer>
    </.solid>
    """
  end

  def mount(_session, _params, socket) do
    {:ok, assign(socket, :count, 10)}
  end

  def handle_event("set_count", %{"value" => number}, socket) do
    {:noreply, assign(socket, :count, String.to_integer(number))}
  end
end
