import { createSignal, onMount, onCleanup, Accessor } from "solid-js";
import { useLiveSolidJS } from "./context";

export type ConnectionState = "connecting" | "open" | "closing" | "closed";

export interface UseLiveConnectionReturn {
  connectionState: Accessor<ConnectionState>;
  isConnected: Accessor<boolean>;
}

/**
 * Monitor WebSocket connection state.
 * Provides reactive signals for connection status.
 * 
 * @example
 * ```tsx
 * import { useLiveConnection } from "live_solidjs"
 * 
 * function ConnectionStatus() {
 *   const { connectionState, isConnected } = useLiveConnection()
 *   
 *   return (
 *     <div>
 *       <p>Status: {connectionState()}</p>
 *       {!isConnected() && <p>⚠️ Disconnected from server</p>}
 *     </div>
 *   )
 * }
 * ```
 */
export function useLiveConnection(): UseLiveConnectionReturn {
  // ✅ 延迟初始化，避免在 SSR 时创建 signal
  let connectionState: Accessor<ConnectionState>;
  let setConnectionState: (value: ConnectionState) => void;
  
  // 在客户端环境中初始化
  if (typeof window !== "undefined") {
    const signal = createSignal<ConnectionState>("connecting");
    connectionState = signal[0];
    setConnectionState = signal[1];
  } else {
    // SSR 环境：返回默认值
    connectionState = () => "closed" as ConnectionState;
    setConnectionState = () => {};
  }

  const isConnected = () => connectionState() === "open";

  onMount(() => {
    // Only access context in onMount (client-side only)
    let live: ReturnType<typeof useLiveSolidJS> | null = null;
    try {
      live = useLiveSolidJS();
    } catch {
      setConnectionState("closed");
      return;
    }

    const liveSocket = live?.liveSocket;
    if (!liveSocket) {
      setConnectionState("closed");
      return;
    }

    const socket = liveSocket.socket;
    if (!socket) {
      setConnectionState("closed");
      return;
    }

    // Get initial connection state
    setConnectionState(socket.connectionState?.() || "closed");

    // Store refs for cleanup
    let openRef: any = null;
    let closeRef: any = null;
    let errorRef: any = null;

    // Register connection event listeners using Phoenix socket API
    openRef = socket.onOpen?.(() => {
      setConnectionState("open");
    });

    closeRef = socket.onClose?.(() => {
      setConnectionState("closed");
    });

    errorRef = socket.onError?.(() => {
      // Update state to reflect current socket state after error
      setConnectionState(socket.connectionState?.() || "closed");
    });

    onCleanup(() => {
      // Clean up event listeners
      const refs = [openRef, closeRef, errorRef].filter((ref) => ref !== null);
      if (refs.length > 0 && socket.off) {
        socket.off(refs);
      }
    });
  });

  return {
    connectionState,
    isConnected,
  };
}
