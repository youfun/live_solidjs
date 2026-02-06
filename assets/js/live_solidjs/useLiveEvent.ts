import { onCleanup, onMount } from "solid-js";

/**
 * Subscribe to Phoenix LiveView server-pushed events via standard `phx:` window events.
 * Uses the native Phoenix push_event/3 protocol — no custom transport.
 *
 * @param event - The event name (server calls `push_event(socket, event, payload)`)
 * @param callback - Function to call with the event payload (from `e.detail`)
 *
 * @example
 * ```tsx
 * import { useLiveEvent } from "live_solidjs"
 *
 * function MyComponent() {
 *   useLiveEvent("highlight", (data) => {
 *     console.log("Highlight item:", data.id)
 *   })
 *
 *   return <div>Listening for highlights...</div>
 * }
 * ```
 */
export function useLiveEvent(
  event: string,
  callback: (payload: Record<string, any>) => void
): void {
  const handler = (e: Event) => {
    callback((e as CustomEvent).detail);
  };

  onMount(() => {
    window.addEventListener(`phx:${event}`, handler);
  });

  onCleanup(() => {
    window.removeEventListener(`phx:${event}`, handler);
  });
}
