defmodule LiveSolidjsExamplesWeb.LiveDemoAssigns do
  @moduledoc """
  Assigns the current demo state.
  """

  import Phoenix.Component
  import Phoenix.LiveView

  def on_mount(:default, _params, _session, socket) do
    socket = attach_hook(socket, :active_tab, :handle_params, &set_active_demo/3)
    {:cont, socket}
  end

  defp set_active_demo(_params, _url, socket) do
    demo =
      case {socket.view, socket.assigns.live_action} do
        {LiveSolidjsExamplesWeb.LiveCounter, _} ->
          :counter

        {LiveSolidjsExamplesWeb.LiveLogList, _} ->
          :log_list

        {LiveSolidjsExamplesWeb.LiveFlashSonner, _} ->
          :flash_sonner

        {LiveSolidjsExamplesWeb.LiveSSR, _} ->
          :ssr

        {LiveSolidjsExamplesWeb.LiveHybridForm, _} ->
          :hybrid_form

        {LiveSolidjsExamplesWeb.LiveSlot, _} ->
          :slot

        {LiveSolidjsExamplesWeb.LiveContext, _} ->
          :context

        {LiveSolidjsExamplesWeb.LiveLinkDemo, _} ->
          :link_demo

        {LiveSolidjsExamplesWeb.LiveLinkUsage, _} ->
          :link_usage

        {LiveSolidjsExamplesWeb.FormExampleLive, _} ->
          :form_example

        {LiveSolidjsExamplesWeb.AdvancedChatLive, _} ->
          :advanced_chat

        {LiveSolidjsExamplesWeb.SwitchLanguageLive, _} ->
          :switch_language

        {LiveSolidjsExamplesWeb.FileUploadLive, _} ->
          :file_upload

        {_view, _live_action} ->
          nil
      end

    {:cont, assign(socket, demo: demo)}
  end
end
