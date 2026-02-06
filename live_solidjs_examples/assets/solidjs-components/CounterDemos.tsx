import { createSignal, Show } from "solid-js";

interface Props {
  count: number;
  active_tab?: string;
  // Event handlers from Elixir on:* attributes
  onIncrement?: (amount: number) => void;
  onDecrement?: (amount: number) => void;
  onReset?: () => void;
  onChangeTab?: (tab: string) => void;
}

export default function CounterDemos(props: Props) {
  console.log("🎯 CounterDemos rendered with props:", {
    count: props.count,
    active_tab: props.active_tab,
    hasOnIncrement: !!props.onIncrement,
    hasOnDecrement: !!props.onDecrement,
    hasOnReset: !!props.onReset,
    onIncrementType: typeof props.onIncrement,
    onDecrementType: typeof props.onDecrement,
    onResetType: typeof props.onReset,
  });

  const [activeTab, setActiveTab] = createSignal(props.active_tab || "phx-click");
  const [amount, setAmount] = createSignal(1);

  const handleTabChange = (tab: string) => {
    console.log("🔀 Tab change requested:", activeTab(), "->", tab);
    setActiveTab(tab);
    props.onChangeTab?.(tab);
  };

  return (
    <div class="max-w-4xl mx-auto p-6">
      <h1 class="text-3xl font-bold mb-6 text-center">计数器演示 - 两种事件处理方式</h1>

      {/* 标签页导航 */}
      <div class="flex border-b mb-6">
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "phx-click"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => handleTabChange("phx-click")}
        >
          方式 1: phx-click (传统)
        </button>
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "event-handlers"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => handleTabChange("event-handlers")}
        >
          方式 2: on:* Event Handlers (推荐) ✨
        </button>
      </div>

      {/* Tab 1: phx-click 方式 */}
      <Show when={activeTab() === "phx-click"}>
        <div class="bg-white rounded-lg shadow-lg p-6">
          <h2 class="text-2xl font-bold mb-4">方式 1: Phoenix LiveView 原生 phx-click</h2>
          
          <div class="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 class="font-semibold text-yellow-800 mb-2">💡 原理</h3>
            <p class="text-sm text-yellow-700 mb-2">
              使用 Phoenix LiveView 的 <code class="bg-yellow-100 px-1 rounded">phx-click</code> 属性，
              事件由 LiveView 直接处理，不经过 SolidJS 事件系统。
            </p>
          </div>

          <PhxClickDemo count={props.count} />

          <div class="mt-6 p-4 bg-gray-100 rounded-lg">
            <h3 class="font-semibold mb-2">代码示例：</h3>
            <pre class="text-xs bg-white p-3 rounded overflow-x-auto"><code>{`// SolidJS 组件 (⚠️ 注意使用 phx-value-* 传递动态值)
<button
  phx-click="set_count"
  phx-value-value={props.count + amount()}
>
  +{amount()}
</button>

// Elixir 服务器端
def handle_event("set_count", %{"value" => number}, socket) do
  {:noreply, assign(socket, :count, number)}
end`}</code></pre>
          </div>

          <div class="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p class="text-sm text-blue-800">
              <strong>优点：</strong> 简单直接，适合简单的事件处理<br/>
              <strong>缺点：</strong> 需要在 JSX 中使用字符串属性，类型安全较弱
            </p>
          </div>
        </div>
      </Show>

      {/* Tab 2: on:* Event Handlers 方式 */}
      <Show when={activeTab() === "event-handlers"}>
        <div class="bg-white rounded-lg shadow-lg p-6">
          <h2 class="text-2xl font-bold mb-4">方式 2: 声明式 on:* Event Handlers (推荐) ✨</h2>
          
          <div class="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 class="font-semibold text-green-800 mb-2">💡 原理</h3>
            <p class="text-sm text-green-700 mb-2">
              在 Elixir 模板中使用 <code class="bg-green-100 px-1 rounded">on:event_name</code> 语法绑定事件，
              组件通过 <code class="bg-green-100 px-1 rounded">props.onEventName?.()</code> 调用。
            </p>
            <p class="text-xs text-green-600 mt-2">
              ⭐ 这是 LiveSolidJS 新增的特性，结合了声明式和类型安全的优点！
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
            <h3 class="font-semibold mb-2">代码示例：</h3>
            <pre class="text-xs bg-white p-3 rounded overflow-x-auto"><code>{`// Elixir 模板
<.solid 
  name="MyComponent" 
  count={@count}
  on:increment={JS.push("increment")}
  on:decrement={JS.push("decrement")}
/>

// SolidJS 组件
interface Props {
  count: number;
  onIncrement?: () => void;
  onDecrement?: () => void;
}

export default function MyComponent(props: Props) {
  return (
    <div>
      <button onClick={() => props.onIncrement?.()}>+</button>
      <span>{props.count}</span>
      <button onClick={() => props.onDecrement?.()}>-</button>
    </div>
  );
}

// Elixir 服务器端
def handle_event("increment", _params, socket) do
  {:noreply, update(socket, :count, &(&1 + 1))}
end`}</code></pre>
          </div>

          <div class="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <p class="text-sm text-blue-800">
              <strong>优点：</strong> 声明式、类型安全、简洁优雅，无需手动导入 hooks<br/>
              <strong>缺点：</strong> 需要 LiveSolidJS 最新版本支持
            </p>
          </div>
        </div>
      </Show>

      {/* 对比总结 */}
      <div class="mt-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-2 border-blue-200">
        <h3 class="text-xl font-bold mb-4">📊 两种方式对比</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b-2 border-blue-300">
                <th class="text-left p-2">特性</th>
                <th class="text-left p-2">phx-click (传统)</th>
                <th class="text-left p-2">on:* Handlers (推荐) ⭐</th>
              </tr>
            </thead>
            <tbody>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">类型安全</td>
                <td class="p-2">❌ 弱 (字符串属性)</td>
                <td class="p-2">✅ 强 (TypeScript 函数)</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">声明式</td>
                <td class="p-2">✅ 是</td>
                <td class="p-2">✅ 是</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">代码简洁度</td>
                <td class="p-2">⭐⭐⭐ (需要计算值)</td>
                <td class="p-2">⭐⭐⭐⭐ (直接调用)</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">学习曲线</td>
                <td class="p-2">低 (熟悉 LiveView)</td>
                <td class="p-2">低 (现代组件模式)</td>
              </tr>
              <tr class="border-b border-blue-200">
                <td class="p-2 font-semibold">IDE 支持</td>
                <td class="p-2">❌ 无自动补全</td>
                <td class="p-2">✅ 完整的类型提示</td>
              </tr>
              <tr>
                <td class="p-2 font-semibold">推荐场景</td>
                <td class="p-2">简单的传统 LiveView 应用</td>
                <td class="p-2">所有现代 SolidJS 应用 ✨</td>
              </tr>
            </tbody>
          </table>
        </div>
        
        <div class="mt-6 p-4 bg-green-50 border border-green-300 rounded-lg">
          <h4 class="font-bold text-green-800 mb-2">💡 为什么推荐 on:* Event Handlers？</h4>
          <ul class="text-sm text-green-700 space-y-1">
            <li>• <strong>类型安全：</strong>完整的 TypeScript 支持，IDE 自动补全和类型检查</li>
            <li>• <strong>声明式：</strong>在 Elixir 模板中清晰声明所有事件绑定</li>
            <li>• <strong>简洁优雅：</strong>无需手动导入 hooks 或计算属性值</li>
            <li>• <strong>一致性：</strong>与 React/Vue 等现代框架的事件模式一致</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// 子组件1: phx-click Demo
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
          phx-click="set_count"
          phx-value-value={props.count - amount()}
        >
          -{amount()}
        </button>
        <span class="text-3xl font-bold">{props.count}</span>
        <button
          class="px-4 py-2 rounded bg-green-500 text-white cursor-pointer hover:bg-green-600"
          phx-click="set_count"
          phx-value-value={props.count + amount()}
        >
          +{amount()}
        </button>
      </div>
      <label class="flex items-center gap-2">
        Amount:
        <input
          onInput={(e) => setAmount(parseInt(e.target.value, 10))}
          type="number"
          class="rounded border px-2 py-1"
          value={amount()}
          min="1"
        />
      </label>
    </div>
  );
}

// 子组件2: Event Handler Demo 的内容部分
interface EventHandlerDemoContentProps {
  count: number;
  amount: number;
  onSetAmount: (value: number) => void;
  onIncrement?: (amount: number) => void;
  onDecrement?: (amount: number) => void;
  onReset?: () => void;
}

function EventHandlerDemoContent(props: EventHandlerDemoContentProps) {
  const [localClicks, setLocalClicks] = createSignal(0);

  const handleIncrement = () => {
    console.log("🔵 Client: increment clicked, amount:", props.amount);
    setLocalClicks(c => c + 1);
    if (props.onIncrement) {
      console.log("🔵 Client: calling onIncrement with amount:", props.amount);
      props.onIncrement(props.amount);
    } else {
      console.warn("⚠️ Client: onIncrement is undefined!");
    }
  };

  const handleDecrement = () => {
    console.log("🔴 Client: decrement clicked, amount:", props.amount);
    setLocalClicks(c => c + 1);
    if (props.onDecrement) {
      console.log("🔴 Client: calling onDecrement with amount:", props.amount);
      props.onDecrement(props.amount);
    } else {
      console.warn("⚠️ Client: onDecrement is undefined!");
    }
  };

  const handleReset = () => {
    console.log("🟡 Client: reset clicked");
    setLocalClicks(0);
    if (props.onReset) {
      console.log("🟡 Client: calling onReset()");
      props.onReset();
    } else {
      console.warn("⚠️ Client: onReset is undefined!");
    }
  };

  return (
    <div>
      <div class="mb-6 p-4 bg-blue-50 rounded-lg">
        <p class="text-sm text-blue-800 mb-2">
          <strong>服务器计数:</strong> {props.count}
        </p>
        <p class="text-sm text-gray-600">
          <strong>本地点击次数:</strong> {localClicks()}
        </p>
        <p class="text-xs text-gray-500 mt-2">
          Debug: onIncrement={typeof props.onIncrement}, 
          onDecrement={typeof props.onDecrement}, 
          onReset={typeof props.onReset},
          amount={props.amount}
        </p>
      </div>

      <div class="flex flex-col justify-center items-center gap-4">
        <div class="flex gap-2">
          <button
            onClick={handleDecrement}
            class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            - 减少 ({props.amount})
          </button>
          <button
            onClick={handleIncrement}
            class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            + 增加 ({props.amount})
          </button>
          <button
            onClick={handleReset}
            class="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            ↺ 重置
          </button>
        </div>
        <label class="flex items-center gap-2">
          Amount:
          <input
            onInput={(e) => props.onSetAmount(parseInt(e.target.value, 10))}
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
