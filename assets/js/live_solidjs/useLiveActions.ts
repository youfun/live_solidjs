import { onCleanup, onMount } from "solid-js";
import { useLiveSolidJS } from "./context";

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

export function useLiveActions(): LiveActions {
  const handlers = new Map<string, Set<(payload: any, action: LiveAction) => void>>();
  let callbackRef: string | undefined;
  let liveRef: ReturnType<typeof useLiveSolidJS> | null = null;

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

  onMount(() => {
    try {
      liveRef = useLiveSolidJS();
      callbackRef = liveRef.handleEvent(ACTION_EVENT, (payload: any) => {
        if (isLiveAction(payload)) {
          dispatch(payload);
        }
      });
    } catch {
      // SSR or no context - ignore
    }
  });

  onCleanup(() => {
    if (callbackRef && liveRef) {
      liveRef.removeHandleEvent(callbackRef);
    }
  });

  return { on };
}
