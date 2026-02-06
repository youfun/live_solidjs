defmodule LiveSolidJS do
  @moduledoc """
  See READ.md for installation instructions and examples.
  """

  use Phoenix.Component
  import Phoenix.HTML

  alias Phoenix.LiveView
  alias Phoenix.LiveView.LiveStream
  alias LiveSolidJS.SSR
  alias LiveSolidJS.Slots
  alias LiveSolidJS.Encoder

  require Logger

  @ssr_default Application.compile_env(:live_solidjs, :ssr, true)

  @doc """
  Render a SolidJS component.
  """
  def solid(assigns) do
    init = assigns.__changed__ == nil
    dead = assigns[:socket] == nil or not LiveView.connected?(assigns[:socket])
    render_ssr? = init and dead and Map.get(assigns, :ssr, @ssr_default)
    use_streams = Enum.any?(assigns, fn {_k, v} -> match?(%LiveStream{}, v) end)
    use_diff = Map.get(assigns, :diff, true)

    # we manually compute __changed__ for the computed props and slots so it's not sent without reason
    {props, props_changed?} = extract(assigns, :props)
    {event_handlers, handlers_changed?} = extract(assigns, :handlers)
    {streams, _streams_changed?} = extract(assigns, :streams)
    {slots, slots_changed?} = extract(assigns, :slots)
    component_name = Map.get(assigns, :name)

    # Calculate streams diff for Phoenix Streams support
    streams_diff = if use_streams, do: calculate_streams_diff(streams, init or dead), else: []

    # On initial render: include stream keys initialized as empty arrays in props
    # On subsequent renders: exclude stream keys from props entirely (streams are sent via streams_diff only)
    props_to_send =
      if init or dead do
        # Initial render: include stream keys as empty arrays
        Enum.reduce(streams, props, fn {key, _}, acc -> Map.put_new(acc, key, []) end)
      else
        # Subsequent renders: exclude stream keys completely
        stream_keys = Map.keys(streams)
        Map.drop(props, stream_keys)
      end

    # Always encode props for SSR and internal use
    encoded_props = Encoder.encode(props_to_send)

    # Calculate props diff for subsequent renders when diff is enabled
    {props_data, props_diff_data} =
      if use_diff and not (init or dead) and props_changed? do
        # Get previous props from process dictionary
        prev_props_key = {:live_solidjs_prev_props, component_name}
        prev_props = Process.get(prev_props_key, %{})

        # Calculate diff using jsonpatch
        props_diff = calculate_props_diff(prev_props, encoded_props)

        # Store current props for next render
        Process.put(prev_props_key, encoded_props)

        {nil, props_diff}
      else
        # Initial render or diff disabled: send full props
        if not (init or dead) do
          # Store props for future diffs
          prev_props_key = {:live_solidjs_prev_props, component_name}
          Process.put(prev_props_key, encoded_props)
        end

        {encoded_props, nil}
      end

    handlers_send? = handlers_changed? or init or dead

    assigns =
      assigns
      |> Map.put_new(:class, nil)
      |> Map.put(:__component_name, component_name)
      |> Map.put(:props, props_data)
      |> Map.put(:props_diff, props_diff_data)
      |> Map.put(:props_changed?, props_changed?)
      |> Map.put(:__encoded_props, encoded_props)
      |> Map.put(
        :event_handlers,
        if(handlers_send?, do: Encoder.encode(event_handlers), else: %{})
      )
      |> Map.put(:streams_diff, Enum.map(streams_diff, &prepare_diff/1))
      |> Map.put(:slots, if(slots_changed?, do: Slots.rendered_slot_map(slots), else: %{}))

    assigns =
      Map.put(assigns, :ssr_render, if(render_ssr?, do: ssr_render(assigns), else: nil))

    computed_changed =
      %{
        props: props_data != nil,
        props_diff: props_diff_data != nil,
        event_handlers: handlers_send?,
        slots: slots_changed?,
        ssr_render: render_ssr?,
        streams_diff: use_streams
      }

    assigns =
      update_in(assigns.__changed__, fn
        nil -> nil
        changed -> for {k, true} <- computed_changed, into: changed, do: {k, true}
      end)

    # It's important to not add extra `\n` in the inner div or it will break hydration
    # Generate a stable ID for the component
    component_id = assigns[:id] || id(component_name)

    assigns = Map.put(assigns, :__component_id, component_id)

    ~H"""
    <div
      id={@__component_id}
      data-name={@__component_name}
      data-props={if @props, do: "#{json(@props)}", else: nil}
      data-props-diff={if @props_diff, do: "#{json(@props_diff)}", else: nil}
      data-event-handlers={"#{json(@event_handlers)}"}
      data-streams-diff={"#{json(@streams_diff)}"}
      data-slots={"#{@slots |> Slots.base_encode_64 |> json}"}
      data-ssr={is_map(@ssr_render)}
      phx-hook="SolidHook"
      class={@class}
    ><div id={"#{@__component_id}-content"} phx-update="ignore"><%= if is_map(@ssr_render), do: raw(@ssr_render[:html]) %></div></div>
    """
  end

  @doc """
  Define inline SolidJS component code using the ~SOLID sigil.

  This sigil writes the SolidJS component code to a file and renders it.
  The component file is created in `assets/js/solid/_build/` directory.

  ## Example

      defmodule MyAppWeb.CounterLive do
        use MyAppWeb, :live_view
        import LiveSolidJS

        def render(assigns) do
          ~SOLID\"\"\"
          import { createSignal } from "solid-js"

          export default function Counter(props) {
            const [count, setCount] = createSignal(props.count || 0)
            return <button onClick={() => setCount(c => c + 1)}>{count()}</button>
          }
          \"\"\"
        end
      end
  """
  defmacro sigil_SOLID({:<<>>, _meta, [string]}, []) do
    caller = __CALLER__
    # Generate component path based on module name
    module_name = caller.module |> Module.split() |> Enum.join("_")
    path = "./assets/js/solid/_build/#{module_name}.tsx"

    # Write the component file at compile time
    with :ok <- File.mkdir_p(Path.dirname(path)) do
      File.write!(path, string)
    end

    quote do
      ~H"""
      <LiveSolidJS.solid
        name={"_build/#{unquote(module_name)}"}
        socket={@socket}
        ssr={get_in(assigns, [:solid_opts, :ssr]) != false}
        class={get_in(assigns, [:solid_opts, :class])}
        {Map.drop(assigns, [:solid_opts, :socket, :flash, :live_action])}
      />
      """
    end
  end

  defp extract(assigns, type) do
    Enum.reduce(assigns, {%{}, false}, fn {key, value}, {acc, changed} ->
      case normalize_key(key, value) do
        ^type -> {Map.put(acc, key, value), changed || key_changed(assigns, key)}
        _ -> {acc, changed}
      end
    end)
  end

  defp normalize_key(key, _val)
       when key in ~w(id class ssr diff name socket __changed__ __given__)a,
       do: :special

  defp normalize_key(_key, [%{__slot__: _}]), do: :slots
  defp normalize_key(_key, %LiveStream{}), do: :streams
  defp normalize_key(key, val) when is_atom(key), do: key |> to_string() |> normalize_key(val)
  # Check for event handler attributes (on:event_name or on-event-name)
  defp normalize_key("on:" <> _event_name, _val), do: :handlers
  defp normalize_key("on-" <> _event_name, _val), do: :handlers
  defp normalize_key(_key, _val), do: :props

  defp key_changed(%{__changed__: nil}, _key), do: true
  defp key_changed(%{__changed__: changed}, key), do: changed[key] != nil

  defp ssr_render(assigns) do
    try do
      name = Map.get(assigns, :name)
      # Use pre-encoded props (handles case where props is nil due to diff mode)
      encoded_props = assigns[:__encoded_props] || Encoder.encode(assigns[:props] || %{})

      SSR.render(name, encoded_props, assigns.slots)
    rescue
      SSR.NotConfigured ->
        nil
    end
  end

  defp json(data), do: Jason.encode!(data, escape: :html_safe)

  defp id(name) do
    # a small trick to avoid collisions of IDs but keep them consistent across dead and live render
    # id(name) is called only once during the whole LiveView lifecycle because it's not using any assigns
    number = Process.get(:live_solidjs_counter, 1)
    Process.put(:live_solidjs_counter, number + 1)
    "#{name}-#{number}"
  end

  # Generates JSON patch operations for LiveStream changes
  # Handles insertions and deletions for Phoenix LiveView streams
  defp calculate_streams_diff(streams, initial)

  defp calculate_streams_diff(streams, true) do
    # for initial render, we want to reset all streams, and then apply the diffs
    init = Enum.map(streams, fn {k, _} -> %{op: "replace", path: "/#{k}", value: []} end)
    diffs = Enum.flat_map(streams, fn {k, stream} -> generate_stream_patches(k, stream) end)
    init ++ diffs
  end

  defp calculate_streams_diff(streams, false) do
    streams
    |> Enum.flat_map(fn {k, stream} -> generate_stream_patches(k, stream) end)
    |> then(fn diff -> [%{op: "test", path: "", value: :rand.uniform(10_000_000)} | diff] end)
  end

  # Generates JSON patch operations for LiveStream changes
  defp generate_stream_patches(stream_name, %LiveStream{} = stream) do
    patches = []

    # Handle reset operation first
    patches =
      if stream.reset?,
        do: [%{op: "replace", path: "/#{stream_name}", value: []} | patches],
        else: patches

    # Handle deletions second
    patches =
      Enum.reduce(stream.deletes, patches, fn dom_id, patches ->
        [%{op: "remove", path: "/#{stream_name}/$$#{dom_id}"} | patches]
      end)

    # Handle insertions third, but reversed
    stream.inserts
    |> Enum.reverse()
    |> Enum.reduce(patches, fn entry, patches ->
      {dom_id, at, item, limit, update_only} =
        case entry do
          {dom_id, at, item, limit} -> {dom_id, at, item, limit, false}
          {dom_id, at, item, limit, update_only} -> {dom_id, at, item, limit, update_only}
        end

      item = Map.put(Encoder.encode(item), :__dom_id, dom_id)

      patches =
        if update_only,
          do: [%{op: "replace", path: "/#{stream_name}/$$#{dom_id}", value: item} | patches],
          else: [
            %{
              op: "upsert",
              path: "/#{stream_name}/#{if at == -1, do: "-", else: at}",
              value: item
            }
            | patches
          ]

      if limit,
        do: [%{op: "limit", path: "/#{stream_name}", value: limit} | patches],
        else: patches
    end)
    |> Enum.reverse()
  end

  # Compress the diff for network transfer
  defp prepare_diff(%{op: op, path: p, value: value}), do: [op, p, value]
  defp prepare_diff(%{op: op, path: p}), do: [op, p]

  # Calculate props diff using jsonpatch
  defp calculate_props_diff(prev_props, current_props)
       when is_map(prev_props) and is_map(current_props) do
    patches = Jsonpatch.diff(prev_props, current_props)
    Enum.map(patches, &normalize_patch/1)
  end

  defp calculate_props_diff(_prev_props, _current_props), do: []

  # Normalize jsonpatch format to our compact format
  # Handle both map format and struct format
  defp normalize_patch(%{"op" => op, "path" => path, "value" => value}) do
    [op, path, value]
  end

  defp normalize_patch(%{"op" => op, "path" => path}) do
    [op, path]
  end

  defp normalize_patch(%{op: op, path: path, value: value}) do
    [Atom.to_string(op), path, value]
  end

  defp normalize_patch(patch) when is_struct(patch) do
    # Handle Jsonpatch.Operation.* structs (e.g., Jsonpatch.Operation.Replace)
    op = patch.__struct__ |> Module.split() |> List.last() |> String.downcase()
    path = Map.get(patch, :path)

    case Map.get(patch, :value) do
      nil -> [op, path]
      value -> [op, path, value]
    end
  end

  defp normalize_patch(patch) do
    # Fallback for unknown formats
    require Logger
    Logger.warning("Unknown patch format: #{inspect(patch)}")
    []
  end
end
