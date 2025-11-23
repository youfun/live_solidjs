import { createSignal } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

// Gemini 修复:
// 遵循 SolidJS 的最佳实践，对于需要响应式更新的 props (如此处的 count),
// 必须通过 props.count 的方式访问，而不能在函数签名中解构。
export function Context(props: { count: number }) {
  const [amount, setAmount] = createSignal(1);
  const { pushEvent } = useLiveSolidJS();

  return (
    <div class="flex flex-col justify-center items-center gap-4">
      <div class="flex flex-row items-center justify-center gap-10">
        <button
          class="px-4 py-2 rounded bg-red-500 text-white cursor-pointer"
          onClick={() => pushEvent("set_count", { value: props.count - amount() })}
        >
          -{amount()}
        </button>
        <span class="text-xl">{props.count}</span>
        <button
          class="px-4 py-2 rounded bg-green-500 text-white cursor-pointer"
          onClick={() => pushEvent("set_count", { value: props.count + amount() })}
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
