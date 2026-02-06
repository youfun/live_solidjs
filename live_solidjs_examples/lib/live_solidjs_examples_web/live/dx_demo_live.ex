defmodule LiveSolidjsExamplesWeb.DxDemoLive do
  @moduledoc """
  Demonstrates new Developer Experience (DX) enhancements:
  - Global Context (live_solidjs_context)
  - Enhanced useLiveForm with liveSubmit, Nested Fields, and Field Arrays
  - s-once static property optimization
  - push_action signals
  """
  use LiveSolidjsExamplesWeb, :live_view
  import LiveSolidJS

  def mount(_params, _session, socket) do
    # 1. Global Context
    socket = assign(socket, :live_solidjs_context, %{
      current_user: %{name: "Admin User", avatar: "👤"},
      site_config: %{theme: "emerald", locale: "zh-CN"}
    })

    # 2. Complex Form Setup
    initial_data = %{
      "name" => "Phoenix + Solid", 
      "bio" => "Modern Full-Stack Development.",
      "address" => %{"city" => "Shanghai", "street" => "Nanjing Road"},
      "tags" => ["Elixir", "SolidJS"]
    }
    socket = assign(socket, :user_form_data, initial_data)
    socket = assign_form(socket, initial_data)

    # 3. Static Data
    cities = ["Beijing", "Shanghai", "Guangzhou", "Shenzhen", "Hangzhou", "Chengdu"]
    
    {:ok, assign(socket, cities: cities, count: 0)}
  end

  def render(assigns) do
    ~H"""
    <div class="max-w-4xl mx-auto p-8">
      <div class="mb-8 flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-extrabold text-gray-900 tracking-tight">Full-Stack DX Enhancement</h1>
          <p class="text-gray-500 mt-1">Directives, Nested Forms, and Context</p>
        </div>
        <div class="flex items-center gap-4">
          <button 
            phx-click="increment" 
            class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm transition-all active:scale-95"
          >
            Server Counter: <%= @count %>
          </button>
          <button 
            phx-click="test_action" 
            class="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 shadow-sm transition-all active:scale-95"
          >
            Scroll to Bottom
          </button>
          <.link navigate="/" class="text-indigo-600 hover:underline font-medium">Back Home</.link>
        </div>
      </div>

      <.solid 
        name="DxDemo" 
        user_form={@form} 
        cities={@cities} 
        server_count={@count}
        s-once={[:cities]} 
        s-debug={true}
      />
    </div>
    """
  end

  def handle_event("increment", _params, socket) do
    {:noreply, update(socket, :count, &(&1 + 1))}
  end

  def handle_event("validate", %{"user" => params}, socket) do
    # params structure: %{"name" => ..., "address" => %{"city" => ...}, "tags" => [...]}
    require Logger
    Logger.debug("Validating user params: #{inspect(params)}")
    socket = assign_form(socket, params)
    {:noreply, socket}
  end

  def handle_event("save_user", %{"user" => params}, socket) do
    # Validate again on submit
    form = validate_user(params)
    
    if form.valid do
      Process.sleep(400)
      socket = 
        socket 
        |> push_action("notify", %{msg: "User '#{params["name"]}' saved successfully!", type: "success"})
      {:noreply, socket}
    else
      # Extract flat list of error messages for the notification
      error_details = 
        form.errors 
        |> Enum.flat_map(fn 
          {_field, messages} when is_list(messages) -> messages
          {_field, nested} when is_map(nested) -> Enum.flat_map(nested, fn {_, msgs} -> msgs end)
          _ -> []
        end)

      socket = 
        socket
        |> assign(:form, form)
        |> push_action("notify", %{
          msg: "Validation failed!", 
          type: "error", 
          details: error_details
        })
      {:noreply, socket}
    end
  end

  def handle_event("test_action", _params, socket) do
    socket = 
      socket
      |> push_action("notify", %{msg: "Scroll to bottom triggered!", type: "info"})
      |> push_action("scroll_to_bottom", %{smooth: true})

    {:noreply, socket}
  end

  defp assign_form(socket, params) do
    form = validate_user(params)
    assign(socket, :form, form)
  end

  defp validate_user(params) do
    errors = 
      %{}
      |> check_length(params, "name", 3)
      |> check_length(params, "bio", 5)

    # Nested error example
    errors = if get_in(params, ["address", "city"]) == "", 
      do: Map.put(errors, "address", %{city: ["City is required"]}), 
      else: errors

    %{
      name: "user",
      values: params,
      errors: errors,
      valid: Enum.empty?(errors)
    }
  end

  defp check_length(errors, params, key, min) do
    if String.length(params[key] || "") < min do
      # SECURITY: Use string keys directly. Never use String.to_atom on user input.
      Map.put(errors, key, ["Too short (min #{min})"])
    else
      errors
    end
  end
end