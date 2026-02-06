import { useLiveSolidJS, useLiveForm, useLiveActions, liveSubmit } from "live_solidjs";
import { Show, For, createSignal } from "solid-js";

// Register directive
const _ = liveSubmit;

export default function DxDemo(props) {
  const { context } = useLiveSolidJS();
  const actions = useLiveActions();
  const form = useLiveForm(() => props.user_form, {
    submitEvent: "save_user"
  });

  const [notification, setNotification] = createSignal(null);

  // Listen for imperative actions from server
  actions.on("notify", (payload) => {
    setNotification(payload);
    setTimeout(() => setNotification(null), 3000);
  });

  actions.on("scroll_to_bottom", (payload) => {
    window.scrollTo({ 
      top: document.documentElement.scrollHeight, 
      behavior: payload.smooth ? 'smooth' : 'auto' 
    });
  });

  return (
    <div class="space-y-8 pb-12">
      {/* 1. Notification Area */}
      <Show when={notification()}>
        {(n) => (
          <div class={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-2xl animate-in fade-in slide-in-from-right duration-300 ${n().type === 'success' ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'}`}>
            <div class="flex items-center gap-3">
              <span class="text-2xl">✅</span>
              <span class="font-bold">{n().msg}</span>
            </div>
          </div>
        )}
      </Show>

      {/* 2. Global Context */}
      <section class="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
        <h2 class="text-xl font-bold mb-4 flex items-center gap-3">
          <span class="p-2 bg-purple-100 rounded-xl text-purple-600">🌐</span>
          Global Context
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-4 bg-gray-50 rounded-xl border border-gray-100">
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">User</p>
            <div class="flex items-center gap-3">
              <span class="text-2xl">{context.current_user?.avatar}</span>
              <p class="font-bold text-gray-800">{context.current_user?.name}</p>
            </div>
          </div>
          <div class="p-4 bg-gray-50 rounded-xl border border-gray-100">
            <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">System</p>
            <p class="text-sm font-medium text-gray-700">Locale: <span class="text-purple-600">{context.site_config?.locale}</span></p>
          </div>
        </div>
      </section>

      {/* 3. Enhanced Complex Form */}
      <section class="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
        <h2 class="text-xl font-bold mb-2 flex items-center gap-3">
          <span class="p-2 bg-blue-100 rounded-xl text-blue-600">📝</span>
          Enhanced Complex Form
        </h2>
        <p class="text-xs text-gray-400 mb-6 font-medium">Automatic naming: <code>user[address][city]</code>, <code>user[tags][]</code></p>
        
        <form use:liveSubmit={form} class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Simple Field */}
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">User Name</label>
              <input 
                {...form.field("name").inputAttrs()} 
                class={`w-full px-4 py-2 border rounded-xl focus:ring-4 focus:outline-none transition-all ${!form.field("name").isValid() ? 'border-red-300 bg-red-50 focus:ring-red-100' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-50'}`}
              />
              <Show when={!form.field("name").isValid()}>
                <p class="text-[10px] text-red-500 font-bold">{form.field("name").errorMessage()}</p>
              </Show>
            </div>

            {/* Nested Field */}
            <div class="space-y-1">
              <label class="block text-sm font-bold text-gray-700">City (Nested: address.city)</label>
              <input 
                {...form.field("address.city").inputAttrs()} 
                class={`w-full px-4 py-2 border rounded-xl focus:ring-4 focus:outline-none transition-all ${!form.field("address.city").isValid() ? 'border-red-300 bg-red-50 focus:ring-red-100' : 'border-gray-200 focus:border-blue-500 focus:ring-blue-50'}`}
              />
              <Show when={!form.field("address.city").isValid()}>
                <p class="text-[10px] text-red-500 font-bold">{form.field("address.city").errorMessage()}</p>
              </Show>
            </div>
          </div>

          {/* Field Array */}
          <div class="space-y-3">
            <label class="block text-sm font-bold text-gray-700">Tags (Field Array)</label>
            <div class="flex flex-wrap gap-2">
              <For each={form.fieldArray("tags").fields()}>
                {(tagField, index) => (
                  <div class="flex items-center gap-1 bg-gray-50 p-1 pl-3 border border-gray-200 rounded-full group">
                    <input 
                      {...tagField.inputAttrs()} 
                      class="bg-transparent border-none p-0 text-xs font-bold text-blue-600 focus:ring-0 w-20"
                    />
                    <button 
                      type="button" 
                      onClick={() => form.fieldArray("tags").remove(index())}
                      class="w-6 h-6 rounded-full flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors text-gray-400"
                    >
                      ×
                    </button>
                  </div>
                )}
              </For>
              <button 
                type="button" 
                onClick={() => form.fieldArray("tags").add("New Tag")}
                class="px-4 py-1.5 border-2 border-dashed border-gray-200 rounded-full text-xs font-bold text-gray-400 hover:border-blue-300 hover:text-blue-500 transition-all"
              >
                + Add Tag
              </button>
            </div>
          </div>

          <div class="pt-4 border-t border-gray-50 flex items-center justify-between">
            <div class="flex gap-4">
               <div class="flex flex-col">
                <span class="text-[9px] uppercase font-black text-gray-300 tracking-tighter">Status</span>
                <span class={`text-[11px] font-black uppercase ${form.isValid() ? 'text-green-500' : 'text-rose-500'}`}>
                  {form.isValid() ? 'Valid' : 'Invalid'}
                </span>
              </div>
              <div class="flex flex-col">
                <span class="text-[9px] uppercase font-black text-gray-300 tracking-tighter">Modified</span>
                <span class={`text-[11px] font-black uppercase ${form.isDirty() ? 'text-blue-500' : 'text-gray-300'}`}>
                  {form.isDirty() ? 'Yes' : 'No'}
                </span>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={!form.isValid() || form.isValidating()}
              class="px-10 py-3 bg-zinc-900 text-white font-black text-sm rounded-xl hover:bg-black transition-all disabled:opacity-20 shadow-xl active:scale-95 flex items-center gap-2"
            >
              <Show when={form.isValidating()}>
                <span class="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              </Show>
              SAVE PROFILE
            </button>
          </div>
        </form>
      </section>

      {/* 4. s-once Optimization */}
      <section class="p-6 bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div class="flex justify-between items-start mb-4">
          <h2 class="text-xl font-bold flex items-center gap-3">
            <span class="p-2 bg-amber-100 rounded-xl text-amber-600">⚡</span>
            s-once Optimization
          </h2>
        </div>
        <p class="text-xs text-gray-500 mb-4">
          The following list is excluded from WebSocket updates after the first render.
        </p>
        <div class="flex flex-wrap gap-2">
          <For each={props.cities}>
            {(city) => (
              <span class="px-3 py-1 bg-gray-50 text-gray-500 rounded-lg text-xs font-bold border border-gray-100">
                {city}
              </span>
            )}
          </For>
        </div>
      </section>
    </div>
  );
}