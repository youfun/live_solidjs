import { createSignal, Accessor } from "solid-js";
import { useLiveSolidJS } from "./context";

export interface UseEventReplyOptions<T> {
  defaultValue?: T | null;
  updateData?: (reply: any, current: T | null) => T;
}

export interface UseEventReplyReturn<T> {
  data: Accessor<T | null>;
  isLoading: Accessor<boolean>;
  execute: <R = any>(payload?: Record<string, any>) => Promise<R>;
  cancel: () => void;
}

/**
 * Handle pushEvent responses from the server.
 * Provides reactive state for data, loading status, and cancellation.
 * 
 * @param event - The event name to push
 * @param options - Configuration options
 * 
 * @example
 * ```tsx
 * import { useEventReply } from "live_solidjs"
 * 
 * interface UserData {
 *   id: number;
 *   name: string;
 * }
 * 
 * function UserFetcher() {
 *   const { data, isLoading, execute, cancel } = useEventReply<UserData>("fetch_user", {
 *     defaultValue: null,
 *     updateData: (reply, current) => reply
 *   })
 *   
 *   return (
 *     <div>
 *       <button onClick={() => execute({ id: 1 })} disabled={isLoading()}>
 *         Fetch User
 *       </button>
 *       {isLoading() && <p>Loading...</p>}
 *       {data() && <p>User: {data()!.name}</p>}
 *     </div>
 *   )
 * }
 * ```
 */
export function useEventReply<T = any>(
  event: string,
  options: UseEventReplyOptions<T> = {}
): UseEventReplyReturn<T> {
  const { defaultValue = null, updateData = (reply) => reply } = options;
  
  // Store live reference, will be populated on first use (client-side only)
  let liveRef: ReturnType<typeof useLiveSolidJS> | null = null;
  
  const getLive = () => {
    if (!liveRef) {
      try {
        liveRef = useLiveSolidJS();
      } catch {
        return null;
      }
    }
    return liveRef;
  };

  const [data, setData] = createSignal<T | null>(defaultValue);
  const [isLoading, setIsLoading] = createSignal(false);
  
  // Use execution token to properly handle cancellation
  // When cancelled, we increment the token so any pending callbacks are ignored
  let executionToken = 0;
  let pendingReject: ((reason?: any) => void) | null = null;

  const execute = <R = any>(payload?: Record<string, any>): Promise<R> => {
    const live = getLive();
    if (!live) {
      return Promise.reject(new Error("LiveSolidJS context not available"));
    }
    if (isLoading()) {
      console.warn(`Event "${event}" is already executing. Call cancel() first if you want to start a new execution.`);
      return Promise.reject(new Error(`Event "${event}" is already executing`));
    }

    setIsLoading(true);
    
    // Create a unique token for this execution
    const currentToken = ++executionToken;

    return new Promise<R>((resolve, reject) => {
      // Store reject function so we can call it on cancel
      pendingReject = reject;

      live.pushEvent(event, payload || {}, (reply: any) => {
        // Only update state if this is still the current execution
        if (currentToken === executionToken) {
          const newData = updateData(reply, data());
          setData(newData as T);
          setIsLoading(false);
          pendingReject = null;
          resolve(reply as R);
        }
        // If tokens don't match, this execution was cancelled - ignore the result
      });
    });
  };

  const cancel = () => {
    // Reject the pending promise if there is one
    if (pendingReject) {
      pendingReject(new Error(`Event "${event}" was cancelled`));
      pendingReject = null;
    }

    // Increment token to invalidate any pending callbacks
    executionToken++;
    setIsLoading(false);
  };

  return {
    data,
    isLoading,
    execute,
    cancel,
  };
}
