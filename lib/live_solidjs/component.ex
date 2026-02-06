defmodule LiveSolidJS.Component do
  @moduledoc """
  DSL for declaring SolidJS component prop schemas and emitted events.
  """

  @type prop_type ::
          :string
          | :integer
          | :float
          | :number
          | :boolean
          | :list
          | :map
          | :atom
          | :any

  @allowed_types ~w(string integer float number boolean list map atom any)a
  @allowed_prop_opts ~w(required default doc)a
  @allowed_emit_opts ~w(doc)a

  defmacro __using__(_opts) do
    quote do
      import LiveSolidJS.Component, only: [prop: 2, prop: 3, emit: 1, emit: 2]

      Module.register_attribute(__MODULE__, :live_solidjs_props, accumulate: true)
      Module.register_attribute(__MODULE__, :live_solidjs_emits, accumulate: true)

      @before_compile LiveSolidJS.Component
    end
  end

  defmacro prop(name, type, opts \\ []) do
    quote bind_quoted: [name: name, type: type, opts: opts] do
      LiveSolidJS.Component.__validate_prop!(name, type, opts, __MODULE__)
      @live_solidjs_props {name, type, opts}
    end
  end

  defmacro emit(name, opts \\ []) do
    quote bind_quoted: [name: name, opts: opts] do
      LiveSolidJS.Component.__validate_emit!(name, opts, __MODULE__)
      @live_solidjs_emits {name, opts}
    end
  end

  defmacro __before_compile__(env) do
    props =
      env.module
      |> Module.get_attribute(:live_solidjs_props)
      |> Enum.reverse()

    emits =
      env.module
      |> Module.get_attribute(:live_solidjs_emits)
      |> Enum.reverse()

    LiveSolidJS.Component.__validate_schema!(props, emits, env.module)

    schema = LiveSolidJS.Component.__build_schema__(props, emits, env.module)

    quote do
      @live_solidjs_schema unquote(Macro.escape(schema))

      def __live_solidjs_schema__ do
        @live_solidjs_schema
      end
    end
  end

  @doc false
  def __validate_prop!(name, type, opts, module) do
    unless is_atom(name) do
      raise ArgumentError, "prop name must be an atom in #{inspect(module)}"
    end

    unless type in @allowed_types do
      raise ArgumentError,
            "invalid prop type #{inspect(type)} in #{inspect(module)}; allowed types: #{inspect(@allowed_types)}"
    end

    unless Keyword.keyword?(opts) do
      raise ArgumentError, "prop options must be a keyword list in #{inspect(module)}"
    end

    unknown_opts = Keyword.keys(opts) -- @allowed_prop_opts

    if unknown_opts != [] do
      raise ArgumentError,
            "invalid prop options #{inspect(unknown_opts)} in #{inspect(module)}; allowed keys: #{inspect(@allowed_prop_opts)}"
    end

    required = Keyword.get(opts, :required, false)

    if required && Keyword.has_key?(opts, :default) do
      raise ArgumentError,
            "prop #{inspect(name)} in #{inspect(module)} cannot be required and have a default"
    end

    if Keyword.has_key?(opts, :default) do
      default = Keyword.get(opts, :default)

      unless type_matches?(type, default) do
        raise ArgumentError,
              "prop #{inspect(name)} default #{inspect(default)} does not match type #{inspect(type)} in #{inspect(module)}"
      end
    end
  end

  @doc false
  def __validate_emit!(name, opts, module) do
    unless is_atom(name) or is_binary(name) do
      raise ArgumentError, "emit name must be an atom or string in #{inspect(module)}"
    end

    unless Keyword.keyword?(opts) do
      raise ArgumentError, "emit options must be a keyword list in #{inspect(module)}"
    end

    unknown_opts = Keyword.keys(opts) -- @allowed_emit_opts

    if unknown_opts != [] do
      raise ArgumentError,
            "invalid emit options #{inspect(unknown_opts)} in #{inspect(module)}; allowed keys: #{inspect(@allowed_emit_opts)}"
    end
  end

  @doc false
  def __validate_schema!(props, emits, module) do
    names = Enum.map(props, fn {name, _type, _opts} -> name end)

    case names -- Enum.uniq(names) do
      [] ->
        :ok

      dupes ->
        raise ArgumentError, "duplicate prop definitions #{inspect(dupes)} in #{inspect(module)}"
    end

    event_names = Enum.map(emits, fn {name, _opts} -> name end)

    case event_names -- Enum.uniq(event_names) do
      [] ->
        :ok

      dupes ->
        raise ArgumentError, "duplicate emit definitions #{inspect(dupes)} in #{inspect(module)}"
    end
  end

  @doc false
  def __build_schema__(props, emits, module) do
    prop_schema =
      Enum.reduce(props, %{}, fn {name, type, opts}, acc ->
        entry = %{
          name: name,
          type: type,
          required: Keyword.get(opts, :required, false),
          default: Keyword.get(opts, :default, nil),
          doc: Keyword.get(opts, :doc, nil)
        }

        Map.put(acc, name, entry)
      end)

    %{
      component: module,
      props: prop_schema,
      prop_order: Enum.map(props, fn {name, _type, _opts} -> name end),
      emits: Enum.map(emits, fn {name, _opts} -> name end)
    }
  end

  @doc """
  Returns the schema for a component module using the DSL.

  ## Examples

      iex> defmodule TestComp do
      ...>   use LiveSolidJS.Component
      ...>   prop :title, :string, required: true
      ...> end
      iex> schema = LiveSolidJS.Component.schema(TestComp)
      iex> schema.component
      TestComp
      iex> schema.props.title.type
      :string
  """
  @spec schema(module()) :: map()
  def schema(module) when is_atom(module) do
    if function_exported?(module, :__live_solidjs_schema__, 0) do
      module.__live_solidjs_schema__()
    else
      raise ArgumentError, "#{inspect(module)} does not define a LiveSolidJS component schema"
    end
  end

  @doc """
  Generate TypeScript definitions for a component schema.
  """
  @spec to_typescript(module(), Keyword.t()) :: String.t()
  def to_typescript(module, opts \\ []) when is_atom(module) do
    schema = schema(module)
    component_name = module |> Module.split() |> List.last()

    interface_name = Keyword.get(opts, :interface, "#{component_name}Props")
    events_name = Keyword.get(opts, :events, "#{component_name}Events")

    props_lines =
      Enum.map_join(schema.prop_order, "\n", fn name ->
        info = Map.fetch!(schema.props, name)
        ts_type = prop_type_to_ts(info.type)
        optional = if info.required, do: "", else: "?"
        doc = info.doc

        line = "  #{name}#{optional}: #{ts_type};"

        if is_binary(doc) and doc != "" do
          "  /** #{doc} */\n#{line}"
        else
          line
        end
      end)

    events_lines =
      case schema.emits do
        [] -> "never"
        emits -> Enum.map_join(emits, " | ", &inspect(to_string(&1)))
      end

    [
      "export interface #{interface_name} {",
      props_lines,
      "}",
      "",
      "export type #{events_name} = #{events_lines};",
      ""
    ]
    |> Enum.join("\n")
  end

  defp type_matches?(_type, nil), do: true
  defp type_matches?(:any, _value), do: true
  defp type_matches?(:string, value), do: is_binary(value)
  defp type_matches?(:integer, value), do: is_integer(value)
  defp type_matches?(:float, value), do: is_float(value)
  defp type_matches?(:number, value), do: is_integer(value) or is_float(value)
  defp type_matches?(:boolean, value), do: is_boolean(value)
  defp type_matches?(:list, value), do: is_list(value)
  defp type_matches?(:map, value), do: is_map(value)
  defp type_matches?(:atom, value), do: is_atom(value)

  defp prop_type_to_ts(:string), do: "string"
  defp prop_type_to_ts(:integer), do: "number"
  defp prop_type_to_ts(:float), do: "number"
  defp prop_type_to_ts(:number), do: "number"
  defp prop_type_to_ts(:boolean), do: "boolean"
  defp prop_type_to_ts(:list), do: "any[]"
  defp prop_type_to_ts(:map), do: "Record<string, any>"
  defp prop_type_to_ts(:atom), do: "string"
  defp prop_type_to_ts(:any), do: "any"
end
