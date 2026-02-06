defmodule LiveSolidJS.ActionTest do
  use ExUnit.Case, async: true

  alias LiveSolidJS

  test "build_action_payload follows standardized protocol" do
    payload = LiveSolidJS.build_action_payload("show_toast", %{message: "ok"}, %{id: "card-1"})

    assert payload["type"] == "show_toast"
    assert payload["id"] == "card-1"
    assert payload["payload"] == %{message: "ok"}
    assert is_integer(payload["timestamp"])
  end
end
