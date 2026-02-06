import { JSX, Accessor } from "solid-js";

export type ConnectionState = "connecting" | "open" | "closing" | "closed";

export interface PhxSocket {
  connectionState: () => ConnectionState;
  onOpen: (callback: () => void) => string;
  onClose: (callback: () => void) => string;
  onError: (callback: () => void) => string;
  off: (refs: string[]) => void;
}

export interface LiveSocket {
  socket: PhxSocket;
  pushHistoryPatch: (event: Event, url: string, mode: "push" | "replace", target: any) => void;
  historyRedirect: (
    event: Event,
    url: string,
    mode: "push" | "replace",
    flash: any,
    target: any
  ) => void;
}

export interface LiveProps {
  pushEvent: (
    event: string,
    payload?: Record<string, any>,
    onReply?: (reply: Record<string, any>) => void,
  ) => Promise<any> | void;
  pushEventTo: (
    phxTarget: string | HTMLElement,
    event: string,
    payload?: Record<string, any>,
    onReply?: (reply: Record<string, any>) => void,
  ) => Promise<any> | void;
  handleEvent: (
    event: string,
    callback: (payload: Record<string, any>) => void,
  ) => string;
  removeHandleEvent: (callbackRef: string) => void;
  upload: (name: string, files: FileList | File[]) => void;
  uploadTo: (target: string, name: string, files: FileList | File[]) => void;
  el: HTMLElement;
  liveSocket: LiveSocket;
  context: Record<string, any>;
}

export interface LinkProps extends JSX.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Uses traditional browser navigation to the new location. This means the whole page is reloaded. */
  href?: string | null;
  /** Patches the current LiveView. The handle_params callback will be invoked with minimum content sent over the wire. */
  patch?: string | null;
  /** Navigates to a LiveView. Only works between LiveViews in the same live_session. */
  navigate?: string | null;
  /** When using patch or navigate, should the browser's history be replaced with pushState? */
  replace?: boolean;
  children?: JSX.Element;
}

export function useLiveSolidJS(): LiveProps;
export function Link(props: LinkProps): JSX.Element;

// Re-export types and functions from useLiveForm
export * from './useLiveForm';

// Re-export types and functions from useLiveUpload
export * from './useLiveUpload';

// useLiveEvent - Subscribe to server-pushed events
export function useLiveEvent<T = Record<string, any>>(
  event: string,
  callback: (payload: T) => void
): void;

// useLiveActions - Subscribe to server action signals
export interface LiveAction {
  type: string;
  id?: string | null;
  payload?: any;
  timestamp: number;
}

export interface LiveActions {
  on: (type: string, handler: (payload: any, action: LiveAction) => void) => () => void;
}

export function useLiveActions(): LiveActions;

// useEventReply - Handle pushEvent responses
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

export function useEventReply<T = any>(
  event: string,
  options?: UseEventReplyOptions<T>
): UseEventReplyReturn<T>;

// useLiveNavigation - Client-side LiveView navigation
export interface NavigationOptions {
  replace?: boolean;
}

export interface UseLiveNavigationReturn {
  patch: (to: string | Record<string, string>, options?: NavigationOptions) => void;
  navigate: (to: string, options?: NavigationOptions) => void;
}

export function useLiveNavigation(): UseLiveNavigationReturn;

// useLiveConnection - Monitor WebSocket connection state
export interface UseLiveConnectionReturn {
  connectionState: Accessor<ConnectionState>;
  isConnected: Accessor<boolean>;
}

export function useLiveConnection(): UseLiveConnectionReturn;
