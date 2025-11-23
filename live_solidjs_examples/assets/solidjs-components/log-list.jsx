import { createSignal, onMount, For } from "solid-js";
import { useLiveSolidJS } from "live_solidjs";

// Gemini 修复:
// 遵循 live_solidjs 的最佳实践，有状态的组件应该通过 useLiveSolidJS 这个 hook 从 context
// 中获取 pushEvent 和 handleEvent 等方法，而不是作为 props 传入。
// 这样可以确保组件的接口更清晰，并且不会与从 data-props 传入的响应式数据混淆。
export function LogList() {
  const { pushEvent, handleEvent } = useLiveSolidJS();
  const [items, setItems] = createSignal([]);
  const [showItems, setShowItems] = createSignal(true);
  const [body, setBody] = createSignal("");

  const addItem = (e) => {
    e.preventDefault();
    pushEvent("add_item", { body: body() });
    setBody("");
  };

  const resetItems = () => setItems([]);

  onMount(() => {
    handleEvent("new_item", (item) => {
      setItems((prevItems) => [item, ...prevItems]);
    });
  });

  return (
    <div class="flex flex-col space-y-3">
      <label class="space-x-2">
        <input
          type="checkbox"
          checked={showItems()}
          onChange={(e) => {
            setShowItems(!showItems());
          }}
        />
        <span>show list</span>
      </label>

      <div class="flex space-x-2">
        <form class="space-x-2">
          <input
            type="text"
            value={body()}
            onInput={(e) => setBody(e.target.value)}
            class="border rounded px-2 py-1"
          />
          <button
            type="submit"
            class="bg-black rounded text-white px-2 py-1 font-bold cursor-pointer"
            onClick={addItem}
          >
            Add item
          </button>
        </form>
        <button
          type="submit"
          class="bg-black rounded text-white px-2 py-1 font-bold cursor-pointer"
          onClick={resetItems}
        >
          Reset items
        </button>
      </div>

      <div class="relative flex flex-col min-h-[400px] overflow-hidden">
        {showItems() && (
          <For each={items()}>
            {(item) => (
              <div class="min-h-fit transform transition-all duration-200 ease-in-out py-2 border-t border-[#eee]">
                {item.id}: {item.body}
              </div>
            )}
          </For>
        )}
      </div>
    </div>
  );
}
