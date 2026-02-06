defmodule LiveSolidJS do
  @moduledoc """
  See READ.md for installation instructions and examples.
  """

  use Phoenix.Component
  import Phoenix.HTML

  alias LiveSolidJS.Encoder
  alias LiveSolidJS.Slots
  alias LiveSolidJS.SSR
  alias Phoenix.LiveView
  alias Phoenix.LiveView.LiveStream

  require Logger

  @ssr_default Application.compile_env(:live_solidjs, :ssr, true)
  @action_event "live_solidjs:action"

  @doc """
  Push a one-off action event to the client without changing assigns.

  The payload follows the standardized action protocol:
  `%{"type" => type, "id" => id, "payload" => payload, "timestamp" => unix_ms}`.

  ## Examples

      iex> socket = %Phoenix.LiveView.Socket{}
      iex> %Phoenix.LiveView.Socket{} = LiveSolidJS.push_action(socket, "my_event", %{foo: "bar"})
  """
  @spec push_action(Phoenix.LiveView.Socket.t(), String.t(), map() | list() | nil) ::
          Phoenix.LiveView.Socket.t()
  def push_action(%LiveView.Socket{} = socket, type, payload \\ %{}) when is_binary(type) do
    LiveView.push_event(socket, @action_event, build_action_payload(type, payload, socket))
  end

  @doc false
  @spec build_action_payload(
          String.t(),
          any(),
          Phoenix.LiveView.Socket.t() | map() | String.t() | nil
        ) :: map()
  def build_action_payload(type, payload, socket_or_id \\ nil) when is_binary(type) do
    id =
      case socket_or_id do
        %LiveView.Socket{assigns: assigns} -> Map.get(assigns, :id)
        %{} = map -> Map.get(map, :id) || Map.get(map, "id")
        id when is_binary(id) -> id
        _ -> nil
      end

    %{
      "type" => type,
      "id" => id,
      "payload" => payload || %{},
      "timestamp" => System.system_time(:millisecond)
    }
  end

  @doc """
  Render a SolidJS component.

  ## Parameters
    * `assigns` - The Phoenix assigns. Must include `name` of the SolidJS component.

  ## Options (as attributes)
    * `s-ssr` - Enable/disable SSR (defaults to application config).
    * `s-diff` - Enable/disable JSON patch diffing (defaults to true).
    * `s-once` - List of keys to only send on initial render.
    * `s-debug` - Enable debug logging on the client.

  ## Examples

      <.solid name="Counter" count={@count} />
  """
  def solid(assigns) do
    meta = get_meta(assigns)
    data = extract_assign_data(assigns, meta.once_keys)
    props_info = prepare_props(assigns, data, meta)

    assigns = do_prepare_solid_assigns(assigns, meta, data, props_info)
    assigns = Map.put(assigns, :ssr_render, do_maybe_render_ssr(assigns, meta))

    computed_changed = do_calculate_computed_changed(assigns, meta, data, props_info)
    assigns = update_changed(assigns, computed_changed)

    ~H"""
    <div
      id={@__component_id}
      data-name={@__component_name}
      data-props={if @props, do: "#{json(@props)}", else: nil}
      data-props-once={if @props_once, do: "#{json(@props_once)}", else: nil}
      data-props-diff={if @props_diff, do: "#{json(@props_diff)}", else: nil}
      data-context={if @context, do: "#{json(@context)}", else: nil}
      data-event-handlers={"#{json(@event_handlers)}"}
      data-streams-diff={"#{json(@streams_diff)}"}
      data-slots={"#{@slots |> Slots.base_encode_64 |> json}"}
      data-ssr={is_map(@ssr_render)}
      data-use-diff={@use_diff |> to_string()}
      data-debug={@debug |> to_string()}
      phx-hook="SolidHook"
      class={@class}
    ><div id={"#{@__component_id}-content"} phx-update="ignore"><%= if is_map(@ssr_render), do: raw(@ssr_render[:html]) %></div></div>
    """
  end

  defp do_prepare_solid_assigns(assigns, meta, data, props_info) do
    handlers_send? = data.handlers_changed? or meta.init or meta.dead
    use_streams = data.streams != %{}
    streams_diff = if use_streams, do: calculate_streams_diff(data.streams, meta.init or meta.dead), else: []
    component_id = assigns[:id] || id(meta.component_name)

    assigns
    |> Map.put_new(:class, nil)
    |> Map.merge(%{
      __component_name: meta.component_name,
      __component_id: component_id,
      props: props_info.props,
      props_once: props_info.props_once,
      props_diff: props_info.props_diff,
      props_changed?: data.props_changed?,
      __encoded_props: props_info.encoded_props_full,
      context: Encoder.encode(meta.context),
      event_handlers: if(handlers_send?, do: Encoder.encode(data.event_handlers), else: %{}),
      streams_diff: Enum.map(streams_diff, &prepare_diff/1),
      slots: if(data.slots_changed?, do: Slots.rendered_slot_map(data.slots), else: %{}),
      use_diff: meta.use_diff,
      debug: meta.debug
    })
  end

  defp do_maybe_render_ssr(assigns, meta) do
    if meta.init and meta.dead and meta.use_ssr, do: ssr_render(assigns)
  end

  defp do_calculate_computed_changed(assigns, meta, data, props_info) do
    handlers_send? = data.handlers_changed? or meta.init or meta.dead

    %{
      props: props_info.props != nil,
      props_once: meta.init or meta.dead,
      props_diff: props_info.props_diff != nil,
      event_handlers: handlers_send?,
      slots: data.slots_changed?,
      ssr_render: (meta.init and meta.dead and meta.use_ssr),
      streams_diff: data.streams != %{},
      context: key_changed(assigns, :live_solidjs_context)
    }
  end

  defp get_meta(assigns) do
    init = assigns.__changed__ == nil
    dead = assigns[:socket] == nil or not LiveView.connected?(assigns[:socket])

    %{
      init: init,
      dead: dead,
      use_ssr: Map.get(assigns, :"s-ssr", @ssr_default),
      use_diff: Map.get(assigns, :"s-diff", true),
      once_keys: normalize_once_keys(Map.get(assigns, :"s-once", [])),
      context: Map.get(assigns, :live_solidjs_context, %{}),
      component_name: Map.get(assigns, :name),
      debug: Map.get(assigns, :"s-debug", false)
    }
  end

  defp extract_assign_data(assigns, once_keys) do
    {props, _} = extract(assigns, :props)
    {once_props, props} = split_once_props(props, once_keys)
    {event_handlers, handlers_changed?} = extract(assigns, :handlers)
    {streams, _} = extract(assigns, :streams)
    {slots, slots_changed?} = extract(assigns, :slots)

    %{
      props: props,
      once_props: once_props,
      props_changed?: props_changed?(assigns, props),
      event_handlers: event_handlers,
      handlers_changed?: handlers_changed?,
      streams: streams,
      slots: slots,
      slots_changed?: slots_changed?
    }
  end

  defp prepare_props(assigns, data, meta) do
    %{props: props, once_props: once_props, streams: streams} = data
    %{init: init, dead: dead, use_diff: use_diff} = meta

    props_to_send =
      if init or dead do
        Enum.reduce(streams, props, fn {key, _}, acc -> Map.put_new(acc, key, []) end)
      else
        Map.drop(props, Map.keys(streams))
      end

    {props_data, props_diff_data} =
      if use_diff and not (init or dead) do
        {nil, calculate_props_diff(props, assigns)}
      else
        {Encoder.encode(props_to_send), nil}
      end

    %{
      props: props_data,
      props_once: Encoder.encode(once_props),
      props_diff: props_diff_data,
      encoded_props_full: Encoder.encode(Map.merge(props, once_props))
    }
  end

  defp update_changed(assigns, computed_changed) do
    update_in(assigns.__changed__, fn
      nil -> nil
      changed -> for {k, true} <- computed_changed, into: changed, do: {k, true}
    end)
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

    name = "_build/#{module_name}"

    quote do
      LiveSolidJS.solid(Map.merge(var!(assigns), %{name: unquote(name)}))
    end
  end

  defp normalize_once_keys(value) do
    value
    |> List.wrap()
    |> Enum.reduce(MapSet.new(), fn
      key, set when is_atom(key) ->
        set
        |> MapSet.put(key)
        |> MapSet.put(Atom.to_string(key))

      key, set when is_binary(key) ->
        MapSet.put(set, key)

      _key, set ->
        set
    end)
  end

  defp split_once_props(props, once_keys) do
    Enum.reduce(props, {%{}, %{}}, fn {key, value}, {once, rest} ->
      if once_key?(key, once_keys) do
        {Map.put(once, key, value), rest}
      else
        {once, Map.put(rest, key, value)}
      end
    end)
  end

  defp props_changed?(assigns, props) do
    Enum.any?(props, fn {key, _value} -> key_changed(assigns, key) end)
  end

  defp once_key?(key, once_keys) do
    cond do
      MapSet.member?(once_keys, key) -> true
      is_atom(key) -> MapSet.member?(once_keys, Atom.to_string(key))
      true -> false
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
       when key in ~w(id class name socket __changed__ __given__ s-ssr s-diff s-debug s-once)a,
       do: :special

  defp normalize_key(_key, [%{__slot__: _}]), do: :slots

  defp normalize_key(_key, %LiveStream{}), do: :streams

  defp normalize_key(key, val) when is_atom(key), do: key |> to_string() |> normalize_key(val)

  # Check for event handler attributes (s-on:event_name)
  defp normalize_key("s-on:" <> _event_name, _val), do: :handlers

  defp normalize_key(_key, _val), do: :props

  defp key_changed(%{__changed__: nil}, _key), do: true

  defp key_changed(%{__changed__: changed}, key), do: changed[key] != nil

  defp ssr_render(assigns) do
    name = Map.get(assigns, :name)

    # Use pre-encoded props (handles case where props is nil due to diff mode)
    encoded_props = assigns[:__encoded_props] || Encoder.encode(assigns[:props] || %{})

    SSR.render(name, encoded_props, assigns.slots)
  rescue
    SSR.NotConfigured ->
      nil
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
        [%{op: "remove", path: "/#{stream_name}/$#{dom_id}"} | patches]
      end)

    # Handle insertions third, but reversed
    stream.inserts
    |> Enum.reverse()
    |> Enum.reduce(patches, fn entry, patches ->
      {dom_id, at, item, limit, update_only} = do_parse_stream_entry(entry)

      item = Map.put(Encoder.encode(item), :__dom_id, dom_id)

      patches =
        if update_only,
          do: [%{op: "replace", path: "/#{stream_name}/$#{dom_id}", value: item} | patches],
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

  defp do_parse_stream_entry({dom_id, at, item, limit}), do: {dom_id, at, item, limit, false}

  defp do_parse_stream_entry({dom_id, at, item, limit, update_only}),
    do: {dom_id, at, item, limit, update_only}

  # Compress the diff for network transfer
  defp prepare_diff(%{op: op, path: p, value: value}), do: [op, p, value]

  defp prepare_diff(%{op: op, path: p}), do: [op, p]

  # Calculates minimal JSON Patch operations for changed props only.
  # Uses Phoenix LiveView's __changed__ tracking to identify what props have changed.
  # For simple values, generates direct replace operations.
  # For complex values (maps, lists), uses Jsonpatch.diff to find minimal changes.
  # Uses LiveSolidJS.Encoder to safely encode structs before diffing.
  defp calculate_props_diff(props, %{__changed__: changed}) do
    props
    |> Enum.flat_map(fn {k, new_value} -> do_calculate_field_diff(k, new_value, changed[k]) end)
    |> do_finalize_diff()
  end

  defp calculate_props_diff(_props, _assigns), do: nil

  defp do_calculate_field_diff(_k, _new_value, nil), do: []

  defp do_calculate_field_diff(k, new_value, true) do
    [%{op: "replace", path: "/#{k}", value: Encoder.encode(new_value)}]
  end

  defp do_calculate_field_diff(k, new_value, old_value) do
    old_encoded = Encoder.encode(old_value)
    new_encoded = Encoder.encode(new_value)

    if is_map(old_encoded) and is_map(new_encoded) do
      Jsonpatch.diff(old_encoded, new_encoded)
      |> Enum.map(fn op ->
        %{op: do_op_to_string(op), path: "/#{k}#{op.path}", value: do_extract_value(op)}
      end)
    else
      [%{op: "replace", path: "/#{k}", value: new_encoded}]
    end
  end

  defp do_finalize_diff([]), do: nil

  defp do_finalize_diff(diff) do
    # Add a harmless test operation to ensure we never have the same diff as before
    [%{op: "test", path: "", value: :rand.uniform(10_000_000)} | diff]
    |> Enum.map(&prepare_diff/1)
  end

  defp do_op_to_string(%Jsonpatch.Operation.Add{}), do: "add"
  defp do_op_to_string(%Jsonpatch.Operation.Replace{}), do: "replace"
  defp do_op_to_string(%Jsonpatch.Operation.Remove{}), do: "remove"
  defp do_op_to_string(%Jsonpatch.Operation.Move{}), do: "move"
  defp do_op_to_string(%Jsonpatch.Operation.Copy{}), do: "copy"
  defp do_op_to_string(%Jsonpatch.Operation.Test{}), do: "test"

  defp do_extract_value(%Jsonpatch.Operation.Remove{}), do: nil
  defp do_extract_value(op), do: Map.get(op, :value)
end
