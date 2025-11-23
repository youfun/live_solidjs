import { createEffect } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

// Gemini 修复:
// 1. 改为接收 props 对象，并通过 props.flash 访问数据以保持响应性。
// 2. 使用 useLiveSolidJS hook 来获取 pushEvent 方法，这是与后端通信的最佳实践。
export function FlashSonner(props) {
  const { pushEvent } = useLiveSolidJS();

  createEffect(() => {
    if (props.flash?.info) {
      // 在实际应用中，这里会调用一个 toast 库
      console.info("Flash info:", props.flash.info);
      // 3 秒后自动清除 flash 消息
      setTimeout(() => {
        pushEvent("lv:clear-flash", { key: "info" });
      }, 3000);
    }
  });

  createEffect(() => {
    if (props.flash?.error) {
      // 在实际应用中，这里会调用一个 toast 库
      console.error("Flash error:", props.flash.error);
      // 3 秒后自动清除 flash 消息
      setTimeout(() => {
        pushEvent("lv:clear-flash", { key: "error" });
      }, 3000);
    }
  });

  // 这个组件的目的是展示如何集成一个 toast 通知库，
  // 例如 a-sonner，它会监听 flash prop 的变化并显示通知。
  // 为简单起见，这里只做一个简单的 div 来显示消息。
  return (
    <div class="fixed top-4 right-4 z-50 space-y-2">
      {props.flash?.info && (
        <div class="bg-blue-500 text-white px-4 py-2 rounded shadow">
          {props.flash.info}
        </div>
      )}
      {props.flash?.error && (
        <div class="bg-red-500 text-white px-4 py-2 rounded shadow">
          {props.flash.error}
        </div>
      )}
    </div>
  );
}
