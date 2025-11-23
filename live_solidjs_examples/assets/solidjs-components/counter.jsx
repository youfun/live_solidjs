import { createSignal } from "solid-js";

// Gemini 修复:
// 在 SolidJS 中，为了使组件能够响应外部传入的 props 的变化，
// 不能在函数签名中直接解构 props (例如 { count })，
// 因为那样会失去响应性。
// 必须接收整个 props 对象，并在 JSX 中通过 props.count 的方式来访问它。
// 这样 SolidJS 的响应式系统才能追踪到 count 值的变化并更新 UI。
export function Counter(props) {
  const [amount, setAmount] = createSignal(1);

  return (
    <div class="flex flex-col justify-center items-center gap-4">
      <div class="flex flex-row items-center justify-center gap-10">
        <button
          class="px-4 py-2 rounded bg-red-500 text-white cursor-pointer"
          phx-click="set_count"
          value={props.count - amount()}
        >
          -{amount()}
        </button>
        <span class="text-xl">{props.count}</span>
        <button
          class="px-4 py-2 rounded bg-green-500 text-white cursor-pointer"
          phx-click="set_count"
          value={props.count + amount()}
        >
          +{amount()}
        </button>
      </div>
      <label>
        Amount:
        <input
          onInput={(e) => setAmount(parseInt(e.target.value, 10))}
          type="number"
          class="rounded"
          value={amount()}
          min="1"
        />
      </label>
    </div>
  );
}
