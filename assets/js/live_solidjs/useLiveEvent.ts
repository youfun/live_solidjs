import { onMount, onCleanup } from "solid-js";
import { useLiveSolidJS } from "./context";

/**
 * Subscribe to LiveView server-pushed events.
 * Automatically manages event subscription lifecycle.
 * 
 * @param event - The event name to subscribe to
 * @param callback - Function to call when the event is received
 * 
 * @example
 * ```tsx
 * import { useLiveEvent } from "live_solidjs"
 * 
 * function MyComponent() {
 *   useLiveEvent("notification", (data) => {
 *     console.log("Received:", data)
 *   })
 *   
 *   return <div>Listening for notifications...</div>
 * }
 * ```
 */
export function useLiveEvent(
  event: string,
  callback: (payload: Record<string, any>) => void
): void {
  let callbackRef: string | undefined;
  let liveRef: ReturnType<typeof useLiveSolidJS> | null = null;

  onMount(() => {
    // Only access context in onMount (client-side only)
    try {
      liveRef = useLiveSolidJS();
      callbackRef = liveRef.handleEvent(event, callback);
    } catch {
      // SSR or no context - ignore
    }
  });

  onCleanup(() => {
    if (callbackRef && liveRef) {
      liveRef.removeHandleEvent(callbackRef);
    }
  });
}
