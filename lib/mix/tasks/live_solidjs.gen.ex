defmodule Mix.Tasks.LiveSolidjs.Gen do
  @moduledoc """
  Generates a LiveSolidJS LiveView and SolidJS component scaffold.

      mix live_solidjs.gen Counter
  """

  @shortdoc "Generate LiveSolidJS component and LiveView"

  use Mix.Task

  @impl Mix.Task
  def run([name]) do
    component = Macro.camelize(name)
    app = Mix.Project.config()[:app] |> to_string()
    web_module = Macro.camelize(app) <> "Web"
    file_base = Macro.underscore(component)

    live_view_path = Path.join(["lib", "#{app}_web", "live", "#{file_base}_live.ex"])
    component_path = Path.join(["assets", "js", "live_solidjs", "components", "#{component}.tsx"])

    Mix.Generator.create_file(live_view_path, live_view_template(web_module, component))
    Mix.Generator.create_file(component_path, component_template(component))
  end

  def run(_args) do
    Mix.raise("Usage: mix live_solidjs.gen ComponentName")
  end

  defp live_view_template(web_module, component) do
    """
    defmodule #{web_module}.#{component}Live do
      use #{web_module}, :live_view
      import LiveSolidJS

      @impl true
      def mount(_params, _session, socket) do
        {:ok, assign(socket, count: 0)}
      end

      @impl true
      def render(assigns) do
        ~H\"\"\"
        <.solid name="#{component}" count={@count} />
        \"\"\"
      end

      @impl true
      def handle_event("increment", _params, socket) do
        {:noreply, update(socket, :count, &(&1 + 1))}
      end
    end
    """
  end

  defp component_template(component) do
    """
    import { useLiveSolidJS } from "live_solidjs";

    export interface #{component}Props {
      count: number;
    }

    export default function #{component}(props: #{component}Props) {
      const live = useLiveSolidJS();

      const increment = () => {
        live.pushEvent("increment");
      };

      return (
        <button type="button" onClick={increment}>
          Count: {props.count}
        </button>
      );
    }
    """
  end
end
