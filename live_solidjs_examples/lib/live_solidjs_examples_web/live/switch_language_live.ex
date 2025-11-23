defmodule LiveSolidjsExamplesWeb.SwitchLanguageLive do
  @moduledoc """
  LiveView for demonstrating language switching with i18n.

  This module showcases how to integrate SolidJS components with
  internationalization (i18n) capabilities using the i18n library.
  """

  use LiveSolidjsExamplesWeb, :live_view

  def mount(_params, _session, socket) do
    {:ok, socket}
  end

  def render(assigns) do
    ~H"""
    <div class="max-w-4xl mx-auto">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">Switch Language</h1>
        
        <p class="text-gray-600">
          Demonstration of i18n integration in SolidJS components with real-time language switching capability.
        </p>
      </div>
      
      <div class="grid gap-8">
        <.solid name="SwitchLanguage" />
        <div class="bg-gray-50 border border-gray-200 rounded-lg p-6">
          <h2 class="text-xl font-semibold text-gray-900 mb-4">How it Works</h2>
          
          <div class="bg-blue-100 border-l-4 border-blue-500 p-3 mb-4 rounded">
            <p class="text-blue-900 text-sm font-semibold">📌 Phoenix LiveView Static Content</p>
            
            <p class="text-blue-800 text-sm">
              The following documentation is rendered by <strong>Phoenix LiveView</strong>
              on the server and is <strong>NOT affected by SolidJS</strong>.
              Only the "Switch Language" component above is a SolidJS interactive component with client-side reactivity.
            </p>
          </div>
          
          <div class="space-y-4 text-gray-700 text-sm">
            <div>
              <h3 class="font-semibold text-gray-900 mb-2">1. i18n Setup</h3>
              
              <p>
                The application uses
                <code class="bg-gray-100 px-2 py-1 rounded">@solid-primitives/i18n</code>
                library
                for internationalization. Language preferences are stored in browser localStorage.
              </p>
            </div>
            
            <div>
              <h3 class="font-semibold text-gray-900 mb-2">2. Language Switching</h3>
              
              <p>
                The <code class="bg-gray-100 px-2 py-1 rounded">SwitchLanguage</code>
                component demonstrates
                real-time language switching using the
                <code class="bg-gray-100 px-2 py-1 rounded">useI18n</code>
                hook.
              </p>
            </div>
            
            <div>
              <h3 class="font-semibold text-gray-900 mb-2">3. Translation Key Usage</h3>
              
              <p>
                All text is accessed through the translator function <code class="bg-gray-100 px-2 py-1 rounded">t()</code>,
                which automatically provides the correct language version based on current locale.
              </p>
            </div>
            
            <div>
              <h3 class="font-semibold text-gray-900 mb-2">4. Persistence</h3>
              
              <p>
                User's language preference is automatically saved to localStorage and restored on page reload,
                providing a seamless user experience.
              </p>
            </div>
          </div>
        </div>
        
        <div class="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h2 class="text-xl font-semibold text-blue-900 mb-4">
            📌 Key Components (Phoenix LiveView Static Content)
          </h2>
          
          <p class="text-blue-800 text-sm mb-4">
            This section shows code examples rendered by Phoenix LiveView. These are static HTML snapshots and do not change based on client-side state.
          </p>
          
          <div class="space-y-3 text-sm">
            <div class="font-mono bg-white p-3 rounded border border-blue-100">
              <p class="text-gray-700">
                <span class="text-blue-600">const</span>
                &#123; locale, setLocale, t &#125;
                <span class="text-blue-600"> = </span> <span class="text-green-600">useI18n</span>()
              </p>
            </div>
            
            <div class="font-mono bg-white p-3 rounded border border-blue-100">
              <p class="text-gray-700">
                <span class="text-green-600">setLocale</span>(<span class="text-orange-600">'zh'</span>)
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
    """
  end
end
