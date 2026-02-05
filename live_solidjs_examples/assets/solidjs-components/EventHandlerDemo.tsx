/**
 * 演示 on:* Event Handlers 的正确使用方式
 * 
 * 在 Elixir 模板中：
 * <.solid name="EventHandlerDemo" count={@count} on:increment={JS.push("increment")} />
 * 
 * 组件通过调用 props.onIncrement?.() 来触发服务器事件
 */
import { createSignal } from "solid-js";

interface Props {
  count: number;
  // Event handlers 会被转换为 onXxx 形式传入
  onIncrement?: () => void;
  onDecrement?: () => void;
  onReset?: () => void;
}

export default function EventHandlerDemo(props: Props) {
  const [localClicks, setLocalClicks] = createSignal(0);

  const handleIncrement = () => {
    setLocalClicks(c => c + 1);
    // 调用从 Elixir 传入的事件处理器
    // 这会触发 JS.push("increment")
    props.onIncrement?.();
  };

  const handleDecrement = () => {
    setLocalClicks(c => c + 1);
    props.onDecrement?.();
  };

  const handleReset = () => {
    setLocalClicks(0);
    props.onReset?.();
  };

  return (
    <div class="p-6 bg-white rounded-lg shadow-lg">
      <h2 class="text-xl font-bold mb-4">🎯 Event Handlers Demo</h2>
      
      <div class="mb-6 p-4 bg-blue-50 rounded-lg">
        <p class="text-sm text-blue-800 mb-2">
          <strong>服务器计数:</strong> {props.count}
        </p>
        <p class="text-sm text-gray-600">
          <strong>本地点击次数:</strong> {localClicks()}
        </p>
      </div>

      <div class="flex gap-2">
        <button
          onClick={handleDecrement}
          class="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          - 减少
        </button>
        <button
          onClick={handleIncrement}
          class="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          + 增加
        </button>
        <button
          onClick={handleReset}
          class="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
        >
          ↺ 重置
        </button>
      </div>

      <div class="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm">
        <p class="font-semibold text-yellow-800">使用方式：</p>
        <code class="block mt-2 text-xs bg-white p-2 rounded">
          {'<.solid name="EventHandlerDemo" count={@count} on:increment={JS.push("increment")} />'}
        </code>
      </div>
    </div>
  );
}
