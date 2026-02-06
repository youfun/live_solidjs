defmodule LiveSolidJS.ComponentSchemaTest do
  use ExUnit.Case, async: true
  doctest LiveSolidJS.Component

  defmodule ExampleComponent do
    use LiveSolidJS.Component

    prop(:data, :list, required: true, doc: "data points")
    prop(:color, :string, default: "blue")
    emit(:on_select)
  end

  test "exports schema from DSL" do
    schema = LiveSolidJS.Component.schema(ExampleComponent)

    assert schema.component == ExampleComponent
    assert schema.props.data.type == :list
    assert schema.props.data.required == true
    assert schema.props.color.default == "blue"
    assert schema.emits == [:on_select]
  end

  test "generates TypeScript definitions" do
    types = LiveSolidJS.Component.to_typescript(ExampleComponent)

    assert types =~ "export interface ExampleComponentProps"
    assert types =~ "data: any[]"
    assert types =~ "color?: string"
    assert types =~ "export type ExampleComponentEvents = \"on_select\""
  end

  test "validates invalid prop types at compile time" do
    assert_raise ArgumentError, ~r/invalid prop type/, fn ->
      Code.compile_string("""
      defmodule LiveSolidJS.BadComponent do
        use LiveSolidJS.Component
        prop :data, :unknown
      end
      """)
    end
  end

  test "rejects required props with defaults" do
    assert_raise ArgumentError, ~r/cannot be required/, fn ->
      Code.compile_string("""
      defmodule LiveSolidJS.BadDefaults do
        use LiveSolidJS.Component
        prop :name, :string, required: true, default: "x"
      end
      """)
    end
  end
end
