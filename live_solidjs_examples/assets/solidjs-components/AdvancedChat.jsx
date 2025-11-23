import { createSignal, createEffect, For } from "solid-js";
import { TransitionGroup } from "solid-transition-group";
import { useLiveSolidJS } from "live_solidjs";

export default function AdvancedChat(props) {
    const live = useLiveSolidJS();
    const [input, setInput] = createSignal("");
    let scrollContainer;

    console.log("AdvancedChat props:", props);
    console.log("AdvancedChat props.messages:", props.messages);

    // Provide a safe accessor for messages
    const messages = () => props.messages ?? [];

    // Auto scroll to bottom when messages change
    createEffect(() => {
        // Track length for dependency
        const len = messages().length;
        // Use setTimeout to allow DOM to update first
        setTimeout(() => {
            if (scrollContainer) {
                scrollContainer.scrollTop = scrollContainer.scrollHeight;
            }
        }, 50);
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input().trim()) return;

        live.pushEvent("new_message", { content: input() });
        setInput("");
    };

    return (
        <div class="flex flex-col h-[600px] max-w-2xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden border border-gray-200 font-sans">
            <header class="bg-slate-800 p-4 text-white flex items-center justify-between">
                <div>
                    <h2 class="text-xl font-bold">Phoenix Streams Chat</h2>
                    <p class="text-slate-300 text-sm">Powered by SolidJS & LiveView</p>
                </div>
                <div class="text-xs bg-slate-700 px-2 py-1 rounded">
                    {messages().length} messages
                </div>
            </header>

            <main class="flex-1 overflow-auto p-4 bg-gray-50" ref={scrollContainer}>
                <TransitionGroup name="message" appear>
                    <For each={messages()} fallback={<div class="text-center text-sm text-gray-400">No messages yet</div>}>
                        {(msg, idx) => (
                            <div class="mb-3" key={msg.id ?? idx()}>
                                <div class="flex items-start gap-3">
                                    <div class="flex-shrink-0 bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold">
                                        {/* If author present, show first letter */}
                                        {msg.user ? msg.user.charAt(0).toUpperCase() : "U"}
                                    </div>
                                    <div>
                                        <div class="text-sm font-medium text-gray-800">
                                            {msg.user ?? "User"}
                                        </div>
                                        <div class="text-sm text-gray-700">
                                            {msg.content}
                                        </div>
                                        {/* Optional timestamp */}
                                        {msg.timestamp && <div class="text-xs text-gray-400 mt-1">{msg.timestamp}</div>}
                                    </div>
                                </div>
                            </div>
                        )}
                    </For>
                </TransitionGroup>
            </main>

            <footer class="p-4 bg-white border-t border-gray-200">
                <form onSubmit={handleSubmit} class="flex gap-3">
                    <input
                        type="text"
                        value={input()}
                        onInput={(e) => setInput(e.target.value)}
                        placeholder="Type a message..."
                        class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                        type="submit"
                        class="px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                        Send
                    </button>
                </form>
            </footer>
        </div>
    );
}
