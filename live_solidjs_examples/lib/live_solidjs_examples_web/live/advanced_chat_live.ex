defmodule LiveSolidjsExamplesWeb.AdvancedChatLive do
  use LiveSolidjsExamplesWeb, :live_view

  defmodule Message do
    @derive LiveSolidJS.Encoder
    defstruct [:id, :name, :content, :inserted_at]
  end

  @impl true
  def render(assigns) do
    ~H"""
    <div class="max-w-4xl mx-auto p-6">
      <h1 class="text-3xl font-bold mb-6">Advanced Chat (Phoenix Streams)</h1>
      
      <div class="bg-white rounded-lg shadow p-6">
        <LiveSolidJS.solid
          name="AdvancedChat"
          messages={@streams.messages}
          username={@username}
          socket={@socket}
          s-ssr={false}
        />
      </div>
    </div>
    """
  end

  @impl true
  def mount(_params, _session, socket) do
    if connected?(socket) do
      Phoenix.PubSub.subscribe(LiveSolidjsExamples.PubSub, "advanced_chat")
    end

    socket =
      socket
      |> assign(:demo, :advanced_chat)
      |> assign(:username, "User-#{System.unique_integer([:positive])}")
      |> stream_configure(:messages, dom_id: &"msg-#{&1.id}")
      |> stream(:messages, [])

    {:ok, socket}
  end

  @impl true
  def handle_event("new_message", %{"content" => content}, socket) do
    msg = %Message{
      id: System.unique_integer([:positive]) |> to_string(),
      name: socket.assigns.username,
      content: content,
      inserted_at: Calendar.strftime(NaiveDateTime.utc_now(), "%H:%M:%S")
    }

    Phoenix.PubSub.broadcast(LiveSolidjsExamples.PubSub, "advanced_chat", {:new_message, msg})

    # Optimistic update (optional, but we'll rely on the broadcast for simplicity or do both)
    # Since we subscribe to our own broadcast, we don't strictly need to insert here if we handle the info.
    # But typically we might want to insert immediately for latency compensation.
    # For this example, let's just let the PubSub handle it to ensure order.
    {:noreply, socket}
  end

  @impl true
  def handle_info({:new_message, msg}, socket) do
    {:noreply, stream_insert(socket, :messages, msg)}
  end
end
