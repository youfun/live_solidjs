defmodule LiveSolidjsExamples.Application do
  # See https://hexdocs.pm/elixir/Application.html
  # for more information on OTP Applications
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      {NodeJS.Supervisor, [path: LiveSolidJS.SSR.NodeJS.server_path(), pool_size: 1]},
      LiveSolidjsExamplesWeb.Telemetry,
      {DNSCluster,
       query: Application.get_env(:live_solidjs_examples, :dns_cluster_query) || :ignore},
      {Phoenix.PubSub, name: LiveSolidjsExamples.PubSub},
      # Start a worker by calling: LiveSolidjsExamples.Worker.start_link(arg)
      # {LiveSolidjsExamples.Worker, arg},
      # Start to serve requests, typically the last entry
      LiveSolidjsExamplesWeb.Endpoint
    ]

    # Set up LiveSolidjsExamples.Telemetry
    LiveSolidjsExamples.Telemetry.setup()

    # See https://hexdocs.pm/elixir/Supervisor.html
    # for other strategies and supported options
    opts = [strategy: :one_for_one, name: LiveSolidjsExamples.Supervisor]
    Supervisor.start_link(children, opts)
  end

  # Tell Phoenix to update the endpoint configuration
  # whenever the application is updated.
  @impl true
  def config_change(changed, _new, removed) do
    LiveSolidjsExamplesWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
