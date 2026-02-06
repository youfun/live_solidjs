import { useLiveSolidJS } from "./context";
import type { LiveSocket } from "./index.d.mts";

export interface NavigationOptions {
  replace?: boolean;
}

export interface UseLiveNavigationReturn {
  patch: (to: string | Record<string, string>, options?: NavigationOptions) => void;
  navigate: (to: string, options?: NavigationOptions) => void;
}

/**
 * Provides client-side LiveView navigation capabilities.
 * 
 * @example
 * ```tsx
 * import { useLiveNavigation } from "live_solidjs"
 * 
 * function Navigation() {
 *   const { patch, navigate } = useLiveNavigation()
 *   
 *   return (
 *     <div>
 *       <button onClick={() => patch("/users?page=2")}>
 *         Patch Current LiveView
 *       </button>
 *       <button onClick={() => patch({ page: "2", sort: "name" })}>
 *         Patch with Params
 *       </button>
 *       <button onClick={() => navigate("/dashboard")}>
 *         Navigate to Dashboard
 *       </button>
 *       <button onClick={() => navigate("/settings", { replace: true })}>
 *         Replace History
 *       </button>
 *     </div>
 *   )
 * }
 * ```
 */
export function useLiveNavigation(): UseLiveNavigationReturn {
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

  const patch = (
    to: string | Record<string, string>,
    options: NavigationOptions = {}
  ) => {
    const live = getLive();
    if (!live) {
      console.warn("LiveSolidJS context not available");
      return;
    }
    
    const liveSocket = live.liveSocket;
    if (!liveSocket) {
      console.warn("LiveSocket not available");
      return;
    }

    let url: string;
    if (typeof to === "string") {
      url = to;
    } else {
      // Convert params object to query string
      const params = new URLSearchParams(to);
      const currentPath = window.location.pathname;
      url = `${currentPath}?${params.toString()}`;
    }

    // Use liveSocket's history methods directly (like LiveVue does)
    const historyMode = options.replace ? "replace" : "push";
    liveSocket.pushHistoryPatch(new Event("click"), url, historyMode, null);
  };

  const navigate = (to: string, options: NavigationOptions = {}) => {
    const live = getLive();
    if (!live) {
      console.warn("LiveSolidJS context not available");
      return;
    }
    
    const liveSocket = live.liveSocket;
    if (!liveSocket) {
      console.warn("LiveSocket not available");
      return;
    }

    // Use liveSocket's history methods directly
    const historyMode = options.replace ? "replace" : "push";
    liveSocket.historyRedirect(new Event("click"), to, historyMode, null, null);
  };

  return {
    patch,
    navigate,
  };
}
