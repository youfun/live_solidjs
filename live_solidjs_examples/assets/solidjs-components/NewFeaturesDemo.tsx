import { createSignal, For, Show } from "solid-js";
import { 
  useLiveSolidJS, 
  useLiveEvent, 
  useEventReply, 
  useLiveNavigation,
  useLiveConnection 
} from "live_solidjs";

interface Todo {
  id: number;
  text: string;
  completed: boolean;
}

interface Activity {
  id: number;
  message: string;
  timestamp: string;
}

interface Props {
  active_tab: string;
  todos: Todo[];
  activity_log: Activity[];
  counter: number;
}

export default function NewFeaturesDemo(props: Props) {
  const live = useLiveSolidJS();
  const [activeTab, setActiveTab] = createSignal(props.active_tab);
  const [newTodoText, setNewTodoText] = createSignal("");
  const [activities, setActivities] = createSignal<Activity[]>([]);
  const [serverMessages, setServerMessages] = createSignal<string[]>([]);

  // ✅ 新功能 1: useLiveConnection - 监控连接状态
  const { connectionState, isConnected } = useLiveConnection();

  // ✅ 新功能 2: useLiveEvent - 订阅服务器推送的事件
  useLiveEvent<Activity>("activity-logged", (data) => {
    console.log("收到活动日志:", data);
    setActivities(prev => [data, ...prev].slice(0, 20)); // 只保留最近20条
  });

  useLiveEvent<{ message: string; type: string }>("server-notification", (data) => {
    console.log("收到服务器通知:", data);
    setServerMessages(prev => [data.message, ...prev].slice(0, 10));
  });

  // ✅ 新功能 3: useEventReply - 带状态管理的事件响应
  const { data: fetchedData, isLoading, execute: fetchData } = useEventReply<{ message: string }>(
    "fetch_data",
    {
      defaultValue: null,
      updateData: (reply) => reply
    }
  );

  // ✅ 新功能 4: useLiveNavigation - 客户端导航
  const { patch, navigate } = useLiveNavigation();

  // 切换标签页（使用 props diffing 优化）
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    // ✅ 使用 s-on:change-tab 事件处理器（新功能）
    // 事件会自动通过 event handlers 发送到服务器
  };

  // 添加 Todo
  const handleAddTodo = () => {
    const text = newTodoText().trim();
    if (text) {
      // ✅ 使用 s-on:add-todo 事件处理器
      live.pushEvent("add_todo", { text });
      setNewTodoText("");
    }
  };

  // 切换 Todo 状态
  const handleToggleTodo = (id: number) => {
    // ✅ 使用 s-on:toggle-todo 事件处理器
    live.pushEvent("toggle_todo", { id });
  };

  // 删除 Todo
  const handleDeleteTodo = (id: number) => {
    // ✅ 使用 s-on:delete-todo 事件处理器
    live.pushEvent("delete_todo", { id });
  };

  return (
    <div class="bg-white rounded-lg shadow-lg">
      {/* 连接状态指示器 - 演示 useLiveConnection */}
      <div class="px-6 py-3 bg-gray-50 border-b flex justify-between items-center">
        <div class="flex items-center gap-2">
          <div class={`w-3 h-3 rounded-full ${isConnected() ? 'bg-green-500' : 'bg-red-500'}`} />
          <span class="text-sm font-medium">
            连接状态: {connectionState()}
          </span>
        </div>
        <div class="text-sm text-gray-600">
          计数器: <span class="font-bold text-blue-600">{props.counter}</span>
        </div>
      </div>

      {/* 标签页导航 */}
      <div class="flex border-b">
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "todos"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => {
            handleTabChange("todos");
            live.pushEvent("change_tab", { tab: "todos" });
          }}
        >
          📝 TodoList (useLiveForm + Props Diffing)
        </button>
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "activity"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => {
            handleTabChange("activity");
            live.pushEvent("change_tab", { tab: "activity" });
          }}
        >
          📊 操作日志 (useLiveEvent)
        </button>
        <button
          class={`px-6 py-3 font-medium transition-colors ${
            activeTab() === "features"
              ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50"
              : "text-gray-600 hover:text-blue-600 hover:bg-gray-50"
          }`}
          onClick={() => {
            handleTabChange("features");
            live.pushEvent("change_tab", { tab: "features" });
          }}
        >
          ✨ 功能说明
        </button>
      </div>

      {/* Tab 1: TodoList - 演示 Props Diffing + Event Handlers */}
      <Show when={activeTab() === "todos"}>
        <div class="p-6">
          <div class="mb-4 flex gap-2">
            <input
              type="text"
              value={newTodoText()}
              onInput={(e) => setNewTodoText(e.currentTarget.value)}
              onKeyPress={(e) => e.key === "Enter" && handleAddTodo()}
              placeholder="输入新任务..."
              class="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAddTodo}
              class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              添加
            </button>
          </div>

          <div class="space-y-2">
            <For each={props.todos}>
              {(todo) => (
                <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={() => handleToggleTodo(todo.id)}
                    class="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span class={`flex-1 ${todo.completed ? "line-through text-gray-500" : ""}`}>
                    {todo.text}
                  </span>
                  <button
                    onClick={() => handleDeleteTodo(todo.id)}
                    class="px-3 py-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    删除
                  </button>
                </div>
              )}
            </For>
          </div>

          <div class="mt-4 text-sm text-gray-600">
            总计: {props.todos.length} 个任务 | 
            已完成: {props.todos.filter(t => t.completed).length} 个
          </div>

         
        </div>
      </Show>

      {/* Tab 2: 操作日志 - 演示 useLiveEvent */}
      <Show when={activeTab() === "activity"}>
        <div class="p-6">
          <div class="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 class="font-bold text-blue-800 mb-2">📡 useLiveEvent 演示</h3>
            <p class="text-sm text-blue-700 mb-3">
              此页面使用 useLiveEvent 订阅服务器推送的事件。
              服务器每3秒自动推送一条消息。
            </p>
            <div class="flex items-center gap-3">
               <button 
                onClick={() => fetchData()}
                disabled={isLoading()}
                class="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading() ? "加载中..." : "手动获取数据 (useEventReply)"}
              </button>
              <Show when={fetchedData()}>
                <span class="text-xs text-blue-600 font-bold">
                  响应: {fetchedData()?.message}
                </span>
              </Show>
            </div>
          </div>

          {/* 服务器通知 */}
          <div class="mb-6">
            <h4 class="font-semibold mb-2">服务器定时消息:</h4>
            <div class="space-y-1">
              <For each={serverMessages()}>
                {(msg) => (
                  <div class="p-2 bg-green-50 text-green-800 rounded text-sm">
                    {msg}
                  </div>
                )}
              </For>
            </div>
          </div>

          {/* 活动日志 */}
          <div>
            <h4 class="font-semibold mb-2">用户操作日志:</h4>
            <div class="space-y-2">
              <For each={activities()}>
                {(activity) => (
                  <div class="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div class="flex justify-between items-start">
                      <span class="text-sm">{activity.message}</span>
                      <span class="text-xs text-gray-500">
                        {new Date(activity.timestamp).toLocaleTimeString('zh-CN')}
                      </span>
                    </div>
                  </div>
                )}
              </For>
              <Show when={activities().length === 0}>
                <div class="text-center text-gray-500 py-8">
                  暂无操作日志，切换到 TodoList 执行一些操作
                </div>
              </Show>
            </div>
          </div>
        </div>
      </Show>

      {/* Tab 3: 功能说明 */}
      <Show when={activeTab() === "features"}>
        <div class="p-6">
          <h2 class="text-2xl font-bold mb-4">✨ LiveSolidJS 新功能</h2>
          
          <div class="space-y-4">
            <div class="p-4 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">1️⃣ Props Diffing (属性差分)</h3>
              <p class="text-sm text-gray-700 mb-2">
                只发送变更的属性，而不是每次都发送完整的 props 对象，大幅减少 WebSocket 传输量。
              </p>
              <code class="text-xs bg-white p-2 rounded block">
                默认启用，可通过 diff=false 禁用
              </code>
            </div>

            <div class="p-4 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">2️⃣ Event Handlers (s-on:*)</h3>
              <p class="text-sm text-gray-700 mb-2">
                在 Elixir 模板中直接绑定 SolidJS 组件事件
              </p>
              <code class="text-xs bg-white p-2 rounded block">
                {'<.solid name="Counter" s-on:increment={JS.push("increment")} />'}
              </code>
              <a href="/event-handler-demo" class="text-xs text-green-600 hover:underline mt-2 inline-block">
                → 查看演示
              </a>
            </div>

            <div class="p-4 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">3️⃣ useLiveEvent</h3>
              <p class="text-sm text-gray-700 mb-2">
                订阅服务器推送的事件，自动管理生命周期
              </p>
              <pre class="text-xs bg-white p-2 rounded block overflow-x-auto">{`useLiveEvent("notification", (data) => {
  console.log(data)
})`}</pre>
            </div>

            <div class="p-4 bg-gradient-to-r from-yellow-50 to-yellow-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">4️⃣ useEventReply</h3>
              <p class="text-sm text-gray-700 mb-2">
                处理 pushEvent 的服务器响应，提供 loading 状态
              </p>
              <pre class="text-xs bg-white p-2 rounded block overflow-x-auto">{`const { data, isLoading, execute } = 
  useEventReply("fetch_data")`}</pre>
            </div>

            <div class="p-4 bg-gradient-to-r from-red-50 to-red-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">5️⃣ useLiveNavigation</h3>
              <p class="text-sm text-gray-700 mb-2">
                客户端 LiveView 导航，patch 或 navigate
              </p>
              <pre class="text-xs bg-white p-2 rounded block overflow-x-auto">{`const { patch, navigate } = 
  useLiveNavigation()
  
patch("/users?page=2")
navigate("/dashboard")`}</pre>
            </div>

            <div class="p-4 bg-gradient-to-r from-pink-50 to-pink-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">6️⃣ useLiveConnection</h3>
              <p class="text-sm text-gray-700 mb-2">
                监控 WebSocket 连接状态（页面顶部实时显示）
              </p>
              <pre class="text-xs bg-white p-2 rounded block overflow-x-auto">{`const { connectionState, isConnected } = 
  useLiveConnection()
  
// connectionState: "open" | "closed" ...
// isConnected: boolean`}</pre>
            </div>

            <div class="p-4 bg-gradient-to-r from-teal-50 to-teal-100 rounded-lg border-2 border-teal-200">
              <div class="flex justify-between items-center mb-2">
                <h3 class="font-bold text-lg">🚀 DX 增强计划 (New!)</h3>
                <span class="px-2 py-0.5 bg-teal-500 text-white text-[10px] font-bold rounded">HOT</span>
              </div>
              <p class="text-sm text-gray-700 mb-3">
                包含全局上下文、增强型响应式表单指令和静态数据传输优化。
              </p>
              <ul class="text-xs space-y-1 mb-3 text-teal-800 font-medium">
                <li>• Global Context (@live_solidjs_context)</li>
                <li>• Enhanced useLiveForm + use:liveSubmit</li>
                <li>• s-once Static Property Optimization</li>
                <li>• push_action Server Signals</li>
              </ul>
              <button 
                onClick={() => navigate("/dx-demo")}
                class="w-full py-2 bg-teal-600 text-white rounded-lg font-bold text-sm hover:bg-teal-700 transition-all shadow-md active:scale-[0.98]"
              >
                进入全栈 DX 演示 →
              </button>
            </div>

            <div class="p-4 bg-gradient-to-r from-indigo-50 to-indigo-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">7️⃣ ~SOLID Sigil</h3>
              <p class="text-sm text-gray-700 mb-2">
                在 LiveView 中内联编写 SolidJS 组件
              </p>
              <code class="text-xs bg-white p-2 rounded block whitespace-pre">
{`~SOLID"""
export default function Counter(props) {
  return <button>{props.count}</button>
}
"""`}
              </code>
            </div>

            <div class="p-4 bg-gradient-to-r from-teal-50 to-teal-100 rounded-lg">
              <h3 class="font-bold text-lg mb-2">8️⃣ LiveSolidJS.Components</h3>
              <p class="text-sm text-gray-700 mb-2">
                自动生成组件函数，无需手动定义
              </p>
              <pre class="text-xs bg-white p-2 rounded block overflow-x-auto">{`use LiveSolidJS.Components, 
  solid_root: ["./assets/js/components"]

# 然后直接使用
<.Counter count={@count} />`}</pre>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}
