defmodule LiveSolidJSTest do
  use ExUnit.Case

  import LiveSolidJS
  import Phoenix.Component
  import Phoenix.LiveViewTest

  alias LiveSolidJS.Test
  alias Phoenix.HTML.Safe
  alias Phoenix.LiveView.Socket
  alias Phoenix.LiveView.TagEngine

  doctest LiveSolidJS
  doctest LiveSolidJS.Encoder

  describe "basic component rendering" do
    def simple_component(assigns) do
      ~H"""
      <.solid name="MyComponent" firstName="john" lastName="doe" />
      """
    end

    test "renders component with correct props" do
      html = render_component(&simple_component/1)
      solid = Test.get_solid(html)

      assert solid.component == "MyComponent"
      assert solid.props == %{"firstName" => "john", "lastName" => "doe"}
    end

    test "generates consistent ID" do
      html = render_component(&simple_component/1)
      solid = Test.get_solid(html)

      assert solid.id =~ ~r/MyComponent-\d+/
    end
  end

  describe "multiple components" do
    def multi_component(assigns) do
      ~H"""
      <div>
        <.solid id="profile-1" firstName="John" name="UserProfile" />
        <.solid id="card-1" firstName="Jane" name="UserCard" />
      </div>
      """
    end

    test "finds first component by default" do
      html = render_component(&multi_component/1)
      solid = Test.get_solid(html)

      assert solid.component == "UserProfile"
      assert solid.props == %{"firstName" => "John"}
    end

    test "finds specific component by name" do
      html = render_component(&multi_component/1)
      solid = Test.get_solid(html, name: "UserCard")

      assert solid.component == "UserCard"
      assert solid.props == %{"firstName" => "Jane"}
    end

    test "finds specific component by id" do
      html = render_component(&multi_component/1)
      solid = Test.get_solid(html, id: "card-1")

      assert solid.component == "UserCard"
      assert solid.id == "card-1"
    end

    test "raises error when component with name not found" do
      html = render_component(&multi_component/1)

      assert_raise RuntimeError,
                   ~r/No SolidJS component found with name="Unknown".*Available components: UserProfile#profile-1, UserCard#card-1/,
                   fn ->
                     Test.get_solid(html, name: "Unknown")
                   end
    end

    test "raises error when component with id not found" do
      html = render_component(&multi_component/1)

      assert_raise RuntimeError,
                   ~r/No SolidJS component found with id="unknown-id".*Available components: UserProfile#profile-1, UserCard#card-1/,
                   fn ->
                     Test.get_solid(html, id: "unknown-id")
                   end
    end
  end

  describe "styling" do
    def styled_component(assigns) do
      ~H"""
      <.solid name="MyComponent" class="bg-blue-500 rounded-sm" />
      """
    end

    test "applies CSS classes" do
      html = render_component(&styled_component/1)
      solid = Test.get_solid(html)

      assert solid.class == "bg-blue-500 rounded-sm"
    end
  end

  describe "SSR behavior" do
    def ssr_component(assigns) do
      ~H"""
      <.solid name="MyComponent" s-ssr={false} />
      """
    end

    test "respects SSR flag" do
      html = render_component(&ssr_component/1)
      solid = Test.get_solid(html)

      assert solid.ssr == false
    end
  end

  describe "s-once props" do
    def once_component(assigns) do
      ~H"""
      <.solid
        name="OnceComponent"
        title={Map.get(assigns, :title, "Hello")}
        config={Map.get(assigns, :config, %{mode: "prod"})}
        s-once={[:config]}
      />
      """
    end

    test "renders once props in data-props-once" do
      html = render_component(&once_component/1)
      solid = Test.get_solid(html)

      assert solid.props == %{"title" => "Hello", "config" => %{"mode" => "prod"}}

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")

      props_once =
        root
        |> Floki.attribute("data-props-once")
        |> List.first()
        |> Jason.decode!()

      assert props_once == %{"config" => %{"mode" => "prod"}}
    end

    test "re-sends once props when not connected (dead render)" do
      # socket: nil makes it 'dead'
      html = render_component(&once_component/1, %{socket: nil})
      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")

      props_once =
        root
        |> Floki.attribute("data-props-once")
        |> List.first()
        |> Jason.decode!()

      assert props_once == %{"config" => %{"mode" => "prod"}}
    end

    test "sends once props on initial connected mount" do
      # Mock a connected socket
      socket = %Socket{transport_pid: self()}
      # __changed__: nil makes it 'init'
      html = render_component(&once_component/1, %{socket: socket, __changed__: nil})

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")

      props_once =
        root
        |> Floki.attribute("data-props-once")
        |> List.first()
        |> Jason.decode!()

      assert props_once == %{"config" => %{"mode" => "prod"}}
    end

    test "does NOT include s-once props in props_diff even if changed" do
      socket = %Socket{transport_pid: self()}

      # Directly call the component function with manual __changed__ to test logic
      assigns = %{
        __changed__: %{title: true, config: true},
        socket: socket,
        name: "OnceComponent",
        title: "New Title",
        config: %{mode: "dev"},
        "s-once": [:config]
      }

      html =
        TagEngine.component(
          &LiveSolidJS.solid/1,
          assigns,
          {__ENV__.module, __ENV__.function, __ENV__.file, 190}
        )
        |> Safe.to_iodata()
        |> IO.iodata_to_binary()

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")

      diff_attr = Floki.attribute(root, "data-props-diff") |> List.first()
      diff = if diff_attr, do: Jason.decode!(diff_attr), else: []

      # title should be in diff
      assert Enum.any?(diff, fn op -> match?(["replace", "/title", "New Title"], op) end)

      # config should NOT be in diff because it's in s-once
      refute Enum.any?(diff, fn op ->
               path = Enum.at(op, 1)
               String.starts_with?(path, "/config")
             end)
    end

    test "handles nested components with s-once" do
      html =
        render_component(fn assigns ->
          ~H"""
          <.solid name="Outer" outer="val1" s-once={[:outer]}>
            <.solid name="Inner" inner="val2" s-once={[:inner]} />
          </.solid>
          """
        end)

      doc = Floki.parse_document!(html)

      # Find Outer
      [outer] = Floki.find(doc, "[data-name='Outer']")
      outer_once = outer |> Floki.attribute("data-props-once") |> List.first() |> Jason.decode!()
      assert outer_once == %{"outer" => "val1"}

      # Find Inner (it will be in the data-slots attribute of Outer, encoded in base64)
      slots_attr = Floki.attribute(outer, "data-slots") |> List.first()

      inner_html =
        slots_attr
        |> Jason.decode!()
        |> Map.get("default")
        |> Base.decode64!()

      inner_doc = Floki.parse_fragment!(inner_html)
      [inner] = Floki.find(inner_doc, "[data-name='Inner']")
      inner_once = inner |> Floki.attribute("data-props-once") |> List.first() |> Jason.decode!()
      assert inner_once == %{"inner" => "val2"}
    end

    test "renders global context in data-context" do
      html =
        render_component(fn assigns ->
          ~H"""
          <.solid name="ContextComponent" live_solidjs_context={%{user_id: 123, role: "admin"}} />
          """
        end)

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")

      context =
        root
        |> Floki.attribute("data-context")
        |> List.first()
        |> Jason.decode!()

      assert context == %{"user_id" => 123, "role" => "admin"}
    end
  end

  describe "slots" do
    def component_with_named_slot(assigns) do
      ~H"""
      <.solid name="WithSlots">
        <:hello>Simple content</:hello>
      </.solid>
      """
    end

    def component_with_inner_block(assigns) do
      ~H"""
      <.solid name="WithSlots">
        Simple content
      </.solid>
      """
    end

    test "renders named slot" do
      html =
        render_component(fn assigns ->
          ~H"""

          <.solid name="WithSlots">

            <:hello>Simple content</:hello>

          </.solid>

          """
        end)

      solid = Test.get_solid(html)

      assert solid.slots["hello"] == "Simple content"
    end

    test "renders default slot with inner_block" do
      html = render_component(&component_with_inner_block/1)
      solid = Test.get_solid(html)

      assert solid.slots == %{"default" => "Simple content"}
    end

    test "encodes slot as base64" do
      html = render_component(&component_with_inner_block/1)

      # Get raw data-slots attribute to verify base64 encoding
      doc = Floki.parse_fragment!(html)
      slots_attr = Floki.attribute(doc, "data-slots")

      slots =
        slots_attr
        |> Jason.decode!()
        |> Enum.map(fn {key, value} -> {key, Base.decode64!(value)} end)
        |> Enum.into(%{})

      assert slots == %{"default" => "Simple content"}
    end

    test "handles empty slots" do
      html =
        render_component(fn assigns ->
          ~H"""
          <.solid name="WithSlots" />
          """
        end)

      solid = Test.get_solid(html)

      assert solid.slots == %{}
    end
  end

  describe "event handlers" do
    test "renders event handlers in data-event-handlers" do
      html =
        render_component(fn assigns ->
          ~H"""
          <.solid name="EventHandler" s-on:click="clicked" s-on:submit={%{event: "saved", payload: %{id: 1}}} />
          """
        end)

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")

      handlers =
        root
        |> Floki.attribute("data-event-handlers")
        |> List.first()
        |> Jason.decode!()

      assert handlers["s-on:click"] == "clicked"
      assert handlers["s-on:submit"] == %{"event" => "saved", "payload" => %{"id" => 1}}
    end
  end

  describe "props diffing" do
    test "calculates diff when props change" do
      # Mock a connected socket to allow diffing
      socket = %Phoenix.LiveView.Socket{transport_pid: self()}

      # Initial render
      assigns = %{
        __changed__: nil,
        name: "DiffComponent",
        count: 1,
        user: %{name: "John"},
        socket: socket
      }

      html = render_component(&LiveSolidJS.solid/1, assigns)

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")
      assert Floki.attribute(root, "data-props-diff") == []

      # Update with changes
      assigns = %{
        __changed__: %{count: 1, user: %{name: "John"}},
        name: "DiffComponent",
        count: 2,
        user: %{name: "Jane"},
        socket: socket
      }

      html = render_component(&LiveSolidJS.solid/1, assigns)

      doc = Floki.parse_document!(html)
      [root] = Floki.find(doc, "[phx-hook='SolidHook']")
      diff_attr = Floki.attribute(root, "data-props-diff") |> List.first()
      assert diff_attr, "data-props-diff should be present"
      diff = Jason.decode!(diff_attr)

      # Should contain a test operation and our diffs
      assert Enum.any?(diff, fn op -> op == ["replace", "/count", 2] end)
      assert Enum.any?(diff, fn op -> op == ["replace", "/user/name", "Jane"] end)
    end
  end

  describe "sigil_SOLID" do
    test "renders inline solid component" do
      assigns = %{socket: nil}

      html =
        render_component(
          fn assigns ->
            ~SOLID"""
            export default function Inline(props) {
              return <div>Inline Component</div>
            }
            """
          end,
          assigns
        )

      solid = Test.get_solid(html)
      assert solid.component =~ ~r/_build/

      # Check if file was written
      module_name = "LiveSolidJSTest"
      path = "./assets/js/solid/_build/#{module_name}.tsx"
      assert File.exists?(path)
      assert File.read!(path) =~ "export default function Inline"
    end
  end
end
