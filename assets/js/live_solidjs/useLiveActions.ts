import { onCleanup, onMount } from "solid-js";

const ACTION_EVENT = "live_solidjs:action";

export interface LiveAction {
  type: string;
  id?: string | null;
  payload?: any;
  timestamp: number;
}

export interface LiveActions {
  on: (type: string, handler: (payload: any, action: LiveAction) => void) => () => void;
}

function isLiveAction(payload: any): payload is LiveAction {
  return (
    payload &&
    typeof payload === "object" &&
    typeof payload.type === "string" &&
    typeof payload.timestamp === "number"
  );
}

/**
 * Hook to listen for server-pushed actions.
 *
 * Uses the standard `phx:live_solidjs:action` window event.
 *
 * @example
 * ```tsx
 * const actions = useLiveActions();
 * actions.on("show_toast", (payload) => toast.success(payload.message));
 * ```
 */
export function useLiveActions(): LiveActions {
  const handlers = new Map<string, Set<(payload: any, action: LiveAction) => void>>();

  const dispatch = (action: LiveAction) => {
    const bucket = handlers.get(action.type);
    if (!bucket) return;

    for (const handler of bucket) {
      handler(action.payload, action);
    }
  };

  const on = (type: string, handler: (payload: any, action: LiveAction) => void) => {
    const bucket = handlers.get(type) ?? new Set();
    bucket.add(handler);
    handlers.set(type, bucket);

    return () => {
      bucket.delete(handler);
      if (bucket.size === 0) {
        handlers.delete(type);
      }
    };
  };

  const windowHandler = (e: Event) => {
    const payload = (e as CustomEvent).detail;
    if (isLiveAction(payload)) {
      dispatch(payload);
    }
  };

  onMount(() => {
    window.addEventListener(`phx:${ACTION_EVENT}`, windowHandler);
  });

  onCleanup(() => {
    window.removeEventListener(`phx:${ACTION_EVENT}`, windowHandler);
  });

  return { on };
}