import { createSignal, Show } from "solid-js";

interface Props {
  count: number;
  active_tab?: string;
  // Event handlers from Elixir s-on:* attributes
  onIncrement?: (payload: { amount: number }) => void;
  onDecrement?: (payload: { amount: number }) => void;
  onReset?: () => void;
  onChangeTab?: (payload: { tab: string }) => void;
}

export default function CounterDemos(props: Props) {
  const [activeTab, setActiveTab] = createSignal(props.active_tab || "phx-click");
  const [amount, setAmount] = createSignal(1);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    props.onChangeTab?.({ tab });
  };

  return (
    <div class="max-w-4xl mx-auto p-6">
      <h1 class="text-3xl font-bold mb-6 text-center">Counter Demos — two event-handling approaches</h1>

      {/* Tabs navigation */}
      <div class="flex border-b mb-6">
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "phx-click"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => handleTabChange("phx-click")}
        >
          Approach 1: phx-click (classic)
        </button>
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "event-handlers"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => handleTabChange("event-handlers")}
        >
          Approach 2: s-on:* Event Handlers (recommended) ✨
        </button>
      </div>

      {/* Tab 1: phx-click approach */}
      <Show when={activeTab() === "phx-click"}>
        <div class="bg-white rounded-lg shadow-lg p-6">
          <h2 class="text-2xl font-bold mb-4">Approach 1: Phoenix LiveView native phx-click</h2>
          
          <div class="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 class="font-semibold text-yellow-800 mb-2">💡 How it works</h3>
            <p class="text-sm text-yellow-700 mb-2">
              Uses Phoenix LiveView's <code class="bg-yellow-100 px-1 rounded">phx-click</code> attribute — events are handled by LiveView directly and bypass SolidJS's event system.
            </p>
          </div>

          <PhxClickDemo count={props.count} />

          <div class="mt-6 p-4 bg-gray-100 rounded-lg">
            <h3 class="font-semibold mb-2">Code example:</h3>
            <pre class="text-xs bg-white p-3 rounded overflow-x-auto"><code>{`// SolidJS component (⚠️ use value or phx-value-* to pass dynamic values)
<button
  phx-click="set_count"
  value={props.count + amount()}
>
  +{amount()}
</button>

// Elixir server-side
def handle_event("set_count", %{"value" => number}, socket) do
  {:noreply, assign(socket, :count, number)}
end`}</code></pre>
          </div>

          <div class="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p class="text-sm text-blue-800">
              <strong>Pros：</strong> Simple and direct — good for basic event handling<br/>
              <strong>Cons：</strong> Requires string attributes in JSX; weaker type-safety
            </p>
          </div>
        </div>
      </Show>

      {/* Tab 2: s-on:* Event Handlers approach */}
      <Show when={activeTab() === "event-handlers"}>
        <div class="bg-white rounded-lg shadow-lg p-6">
          <h2 class="text-2xl font-bold mb-4">Approach 2: Declarative s-on:* Event Handlers (recommended) ✨</h2>
          
          <div class="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 class="font-semibold text-green-800 mb-2">💡 How it works</h3>
            <p class="text-sm text-green-700 mb-2">
              Use the <code class="bg-green-100 px-1 rounded">s-on:event_name</code> syntax in Elixir templates — components call <code class="bg-green-100 px-1 rounded">props.onEventName?.()</code>.
            </p>
            <p class="text-xs text-green-600 mt-2">
              ⭐ This is a LiveSolidJS feature that combines declarative style with strong typing!
            </p>
          </div>

          <EventHandlerDemoContent 
            count={props.count} 
            amount={amount()}
            onSetAmount={setAmount}
            onIncrement={props.onIncrement}
            onDecrement={props.onDecrement}
            onReset={props.onReset}
          />

          <div class="mt-6 p-4 bg-gray-100 rounded-lg">
            <h3 class="font-semibold mb-2">Code example:</h3>
            <pre class="text-xs bg-white p-3 rounded overflow-x-auto"><code>{`// Elixir template
<.solid 
  name="MyComponent" 
  count={@count}
  on:increment={JS.push("increment")}
  on:decrement={JS.push("decrement")}
/>

// SolidJS component
interface Props {
  count: number;
  onIncrement?: (payload: { amount: number }) => void;
  onDecrement?: (payload: { amount: number }) => void;
}

export default function MyComponent(props: Props) {
  return (
    <div>
      <button onClick={() => props.onIncrement?.({ amount: 1 })}>+</button>
      <span>{props.count}</span>
      <button onClick={() => props.onDecrement?.({ amount: 1 })}>-</button>
    </div>
  );
}

// Elixir server-side
def handle_event("increment", _params, socket) do
  {:noreply, update(socket, :count, &(&1 + 1))}
end`}</code></pre>
          </div>

          <div class="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p class="text-sm text-blue-800">
              <strong>Pros：</strong> Declarative, strongly-typed, concise — no manual hooks import<br/>
              <strong>Cons：</strong> Requires a recent LiveSolidJS version
            </p>
          </div>
        </div>
      </Show>

      {/* Comparison summary */}
      <div class="mt-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-2 border-blue-200">
        <h3 class="text-xl font-bold mb-4">📊 Comparison</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b-2 border-blue-300">
                <th class="text-left p-2">Feature</th>
                <th class="text-left p-2">phx-click (classic)</th>
                <th class="text-left p-2">s-on:* Handlers (recommended) ⭐</th>
              </tr>
            </thead>
            <tbody>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">Type safety</td>
                <td class="p-2">❌ Weak (string props)</td>
                <td class="p-2">✅ Strong (TypeScript functions)</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">Declarative</td>
                <td class="p-2">✅ Yes</td>
                <td class="p-2">✅ Yes</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">Code conciseness</td>
                <td class="p-2">⭐⭐⭐ (requires computed values)</td>
                <td class="p-2">⭐⭐⭐⭐ (direct calls)</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">Learning curve</td>
                <td class="p-2">Low (if familiar with LiveView)</td>
                <td class="p-2">Low (modern component patterns)</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">IDE support</td>
                <td class="p-2">❌ No autocomplete</td>
                <td class="p-2">✅ Full type hints</td>
              </tr>
              <tr>
                <td class="p-2 font-semibold">Recommended scenarios</td>
                <td class="p-2">Simple traditional LiveView apps</td>
                <td class="p-2">All modern SolidJS apps ✨</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div class="mt-6 p-4 bg-green-50 border border-green-300 rounded-lg">
          <h4 class="font-bold text-green-800 mb-2">💡 Why recommend s-on:* Event Handlers?</h4>
          <ul class="text-sm text-green-700 space-y-1">
            <li>• <strong>Type safety：</strong>Full TypeScript support, IDE autocomplete and type checks</li>
            <li>• <strong>Declarative：</strong>Clearly declare all event bindings in Elixir templates</li>
            <li>• <strong>Concise：</strong>No manual hooks or computed prop plumbing</li>
            <li>• <strong>Consistency：</strong>Matches event patterns used in React/Vue and other modern frameworks</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// Subcomponent 1: phx-click Demo
interface PhxClickDemoProps {
  count: number;
}

function PhxClickDemo(props: PhxClickDemoProps) {
  const [amount, setAmount] = createSignal(1);

  return (
    <div class="flex flex-col justify-center items-center gap-4">
      <div class="flex flex-row items-center justify-center gap-10">
        <button
          class="px-4 py-2 rounded bg-red-500 text-white cursor-pointer hover:bg-red-600"
          phx-click="decrement_by_amount"
          phx-value-amount={amount()}
        >
          -{amount()}
        </button>
        <span class="text-3xl font-bold">{props.count}</span>
        <button
          class="px-4 py-2 rounded bg-green-500 text-white cursor-pointer hover:bg-green-600"
          phx-click="increment_by_amount"
          phx-value-amount={amount()}
        >
          +{amount()}
        </button>
      </div>
      <label class="flex items-center gap-2">
        Amount:
        <input
          onInput={(e) => setAmount(parseInt(e.currentTarget.value, 10))}
          type="number"
          class="rounded border px-2 py-1"
          value={amount()}
          min="1"
        />
      </label>
    </div>
  );
}

// Subcomponent 2: Event Handler Demo content
interface EventHandlerDemoContentProps {
  count: number;
  amount: number;
  onSetAmount: (value: number) => void;
  onIncrement?: (payload: { amount: number }) => void;
  onDecrement?: (payload: { amount: number }) => void;
  onReset?: () => void;
}

function EventHandlerDemoContent(props: EventHandlerDemoContentProps) {
  const [localClicks, setLocalClicks] = createSignal(0);

  const handleIncrement = () => {
    setLocalClicks(c => c + 1);
    props.onIncrement?.({ amount: props.amount });
  };

  const handleDecrement = () => {
    setLocalClicks(c => c + 1);
    props.onDecrement?.({ amount: props.amount });
  };

  const handleReset = () => {
    setLocalClicks(0);
    props.onReset?.();
  };

  return (
    <div>
      <div class="mb-6 p-4 bg-blue-50 rounded-lg">
        <p class="text-sm text-blue-800 mb-2">
          <strong>Server count:</strong> {props.count}
        </p>
        <p class="text-sm text-gray-600">
          <strong>Local clicks:</strong> {localClicks()}
        </p>
      </div>

      <div class="flex flex-col justify-center items-center gap-4">
        <div class="flex gap-2">
          <button
            onClick={handleDecrement}
            class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            - Decrease ({props.amount})
          </button>
          <button
            onClick={handleIncrement}
            class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            + Increase ({props.amount})
          </button>
          <button
            onClick={handleReset}
            class="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            ↺ Reset
          </button>
        </div>
        <label class="flex items-center gap-2">
          Amount:
          <input
            onInput={(e) => props.onSetAmount(parseInt(e.currentTarget.value, 10))}
            type="number"
            class="rounded border px-2 py-1"
            value={props.amount}
            min="1"
          />
        </label>
      </div>
    </div>
  );
}
