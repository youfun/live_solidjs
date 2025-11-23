defmodule LiveSolidjsExamples.Telemetry do
  require Logger

  def setup() do
    :ok =
      :telemetry.attach(
        "live-solidjs-ssr-logger",
        [:live_solidjs, :ssr, :stop],
        &LiveSolidjsExamples.Telemetry.handle_event/4,
        nil
      )
  end

  def handle_event([:live_solidjs, :ssr, :stop], %{duration: duration}, metadata, _config) do
    duration_ms = System.convert_time_unit(duration, :native, :microsecond)
    Logger.info("SSR completed for component: #{metadata.component} in #{duration_ms}µs")
  end
end
