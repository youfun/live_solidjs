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
  const live = useLiveSolidJS();
  let callbackRef: string | undefined;

  onMount(() => {
    callbackRef = live.handleEvent(event, callback);
  });

  onCleanup(() => {
    if (callbackRef) {
      live.removeHandleEvent(callbackRef);
    }
  });
}
