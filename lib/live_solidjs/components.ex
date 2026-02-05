defmodule LiveSolidJS.Components do
  @moduledoc """
  Automatically generate Elixir component functions for SolidJS components.
  
  This module scans specified directories for SolidJS component files and 
  generates corresponding Elixir component functions that can be used in 
  LiveView templates.
  
  ## Usage
  
      defmodule MyAppWeb.MyLive do
        use MyAppWeb, :live_view
        use LiveSolidJS.Components, solid_root: ["./assets/js/components"]
        
        def render(assigns) do
          ~H\"\"\"
          <.Counter count={@count} />
          <.TodoList items={@todos} />
          \"\"\"
        end
      end
  
  ## Options
  
    * `:solid_root` - List of directories to scan for SolidJS components
    * `:component_pattern` - Regex pattern to match component files (default: ~r/\\.tsx?$/)
  """

  defmacro __using__(opts) do
    solid_roots = Keyword.get(opts, :solid_root, []) |> List.wrap()
    component_pattern = Keyword.get(opts, :component_pattern, ~r/\.tsx?$/)

    # Discover components at compile time
    components = LiveSolidJS.Components.discover_components(solid_roots, component_pattern)

    component_functions =
      for {name, _path} <- components do
        # Convert PascalCase to snake_case for function name
        function_name = name |> Macro.underscore() |> String.to_atom()

        quote do
          @doc """
          Renders the `#{unquote(name)}` SolidJS component.
          
          All assigns are passed as props to the component.
          """
          def unquote(function_name)(assigns) do
            assigns = Map.put(assigns, :name, unquote(name))
            LiveSolidJS.solid(assigns)
          end
        end
      end

    quote do
      import LiveSolidJS, only: [solid: 1]
      unquote_splicing(component_functions)
    end
  end

  @doc false
  def discover_components(roots, pattern) when is_list(roots) do
    roots
    |> Enum.flat_map(fn root ->
      discover_components(root, pattern)
    end)
    |> Enum.uniq_by(fn {name, _path} -> name end)
  end

  def discover_components(root, pattern) when is_binary(root) do
    expanded_root = Path.expand(root)

    if File.exists?(expanded_root) do
      expanded_root
      |> Path.join("**/*")
      |> Path.wildcard()
      |> Enum.filter(&Regex.match?(pattern, &1))
      |> Enum.filter(&File.regular?/1)
      |> Enum.map(fn path ->
        component_name = extract_component_name(path, expanded_root)
        {component_name, path}
      end)
      |> Enum.reject(fn {name, _} -> is_nil(name) end)
    else
      []
    end
  end

  defp extract_component_name(path, root) do
    relative = Path.relative_to(path, root)
    
    # Remove extension and get base name
    base =
      relative
      |> Path.rootname()
      |> Path.basename()

    # Convert to PascalCase if needed
    if String.match?(base, ~r/^[A-Z]/) do
      base
    else
      # index.tsx -> use parent directory name
      if base == "index" do
        relative
        |> Path.dirname()
        |> Path.basename()
        |> Macro.camelize()
      else
        Macro.camelize(base)
      end
    end
  end
end
