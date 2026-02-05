defmodule LiveSolidjsExamplesWeb.Router do
  use LiveSolidjsExamplesWeb, :router

  pipeline :browser do
    plug :accepts, ["html"]
    plug :fetch_session
    plug :fetch_live_flash
    plug :put_root_layout, html: {LiveSolidjsExamplesWeb.Layouts, :root}
    plug :protect_from_forgery
    plug :put_secure_browser_headers
  end

  # pipeline :api do
  #   plug :accepts, ["json"]
  # end

  scope "/", LiveSolidjsExamplesWeb do
    pipe_through :browser

    get "/", PageController, :home
    get "/lazy", PageController, :lazy
    get "/simple", PageController, :simple
    get "/simple-props", PageController, :simple_props
    get "/typescript", PageController, :typescript

    live "/live-counter", LiveCounter
    live "/context", LiveContext
    live "/log-list", LiveLogList
    live "/flash-sonner", LiveFlashSonner
    live "/ssr", LiveSSR
    live "/hybrid-form", LiveHybridForm
    live "/slot", LiveSlot
    live "/link-demo", LiveLinkDemo
    live "/link-usage", LiveLinkUsage
    live "/form-example", FormExampleLive
    live "/advanced-chat", AdvancedChatLive
    live "/switch-language", SwitchLanguageLive
    live "/file-upload", FileUploadLive
    live "/new-features", NewFeaturesDemo
    live "/event-handler-demo", EventHandlerDemoLive
  end

  # Other scopes may use custom stacks.
  # scope "/api", LiveSolidjsExamplesWeb do
  #   pipe_through :api
  # end
end
