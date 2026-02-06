defmodule LiveSolidJS.Test do
  @moduledoc """
  Helpers for testing LiveSolidJS components and views.

  ## Overview

  LiveSolidJS testing differs from traditional Phoenix LiveView testing in how components
  are rendered and inspected:

  * In Phoenix LiveView testing, you use `Phoenix.LiveViewTest.render_component/2`
    to get the final rendered HTML
  * In LiveSolidJS testing, `render_component/2` returns an unrendered LiveSolidJS root
    element containing the SolidJS component's configuration

  This module provides helpers to extract and inspect SolidJS component data from the
  LiveSolidJS root element, including:

  * Component name and ID
  * Props passed to the component
  * Event handlers and their operations
  * Server-side rendering (SSR) status
  * Slot content
  * CSS classes

  ## Examples

      # Render a LiveSolidJS component and inspect its properties
      {:ok, view, _html} = live(conn, "/")
      solid = LiveSolidJS.Test.get_solid(view)

      # Basic component info
      assert solid.component == "MyComponent"
      assert solid.props["title"] == "Hello"

      # Event handlers
      assert solid.handlers["click"] == JS.push("click")

      # SSR status and styling
      assert solid.ssr == true
      assert solid.class == "my-custom-class"
  """

  @compile {:no_warn_undefined, Floki}

  @doc """
  Extracts SolidJS component information from a LiveView or HTML string.

  When multiple SolidJS components are present, you can specify which one to extract using
  either the `:name` or `:id` option.

  Returns a map containing the component's configuration:
    * `:component` - The SolidJS component name (from `data-name` attribute)
    * `:id` - The unique component identifier (auto-generated or explicitly set)
    * `:props` - The decoded props passed to the component
    * `:handlers` - Map of event handlers and their operations
    * `:slots` - Base64 encoded slot content
    * `:ssr` - Boolean indicating if server-side rendering was performed
    * `:class` - CSS classes applied to the component root element

  ## Options
    * `:name` - Find component by name (from `data-name` attribute)
    * `:id` - Find component by ID

  ## Examples

      # From a LiveView, get first SolidJS component
      {:ok, view, _html} = live(conn, "/")
      solid = LiveSolidJS.Test.get_solid(view)

      # Get specific component by name
      solid = LiveSolidJS.Test.get_solid(view, name: "MyComponent")

      # Get specific component by ID
      solid = LiveSolidJS.Test.get_solid(view, id: "my-component-1")
  """
  def get_solid(view, opts \\ [])

  def get_solid(view, opts) when is_struct(view, Phoenix.LiveViewTest.View) do
    view |> Phoenix.LiveViewTest.render() |> get_solid(opts)
  end

  def get_solid(html, opts) when is_binary(html) do
    if Code.ensure_loaded?(Floki) do
      solid =
        html
        |> Floki.parse_document!()
        |> Floki.find("[phx-hook='SolidHook']")
        |> find_component!(opts)

      props = Jason.decode!(attr(solid, "data-props") || "{}")
      props_once = Jason.decode!(attr(solid, "data-props-once") || "{}")

      %{
        props: Map.merge(props, props_once),
        component: attr(solid, "data-name"),
        id: attr(solid, "id"),
        slots: extract_base64_slots(attr(solid, "data-slots")),
        ssr: if(is_nil(attr(solid, "data-ssr")), do: false, else: true),
        class: attr(solid, "class")
      }
    else
      raise "Floki is not installed. Add {:floki, \">= 0.30.0\", only: :test} to your dependencies to use LiveSolidJS.Test"
    end
  end

  defp extract_base64_slots(slots) do
    slots
    |> Jason.decode!()
    |> Enum.map(fn {key, value} -> {key, Base.decode64!(value)} end)
    |> Enum.into(%{})
  end

  defp find_component!(components, opts) do
    available = Enum.map_join(components, ", ", &"#{attr(&1, "data-name")}##{attr(&1, "id")}")

    components =
      Enum.reduce(opts, components, fn
        {:id, id}, result ->
          with [] <- Enum.filter(result, &(attr(&1, "id") == id)) do
            raise "No SolidJS component found with id=\"#{id}\". Available components: #{available}"
          end

        {:name, name}, result ->
          with [] <- Enum.filter(result, &(attr(&1, "data-name") == name)) do
            raise "No SolidJS component found with name=\"#{name}\". Available components: #{available}"
          end

        {key, _}, _result ->
          raise ArgumentError, "invalid keyword option for get_solid/2: #{key}"
      end)

    case components do
      [solid | _] ->
        solid

      [] ->
        raise "No SolidJS components found in the rendered HTML"
    end
  end

  defp attr(element, name) do
    case Floki.attribute(element, name) do
      [value] -> value
      [] -> nil
    end
  end
end
