import { createContext, useContext, JSX } from "solid-js";
import type { LiveProps } from "./index.d.mts";

export const LiveSolidJSContext = createContext<LiveProps | null>(null);

interface LiveSolidJSProviderProps extends LiveProps {
  children?: JSX.Element;
}

export function LiveSolidJSProvider(props: LiveSolidJSProviderProps) {
  return (
    <LiveSolidJSContext.Provider value={{
      pushEvent: props.pushEvent,
      pushEventTo: props.pushEventTo,
      handleEvent: props.handleEvent,
      removeHandleEvent: props.removeHandleEvent,
      upload: props.upload,
      uploadTo: props.uploadTo,
      el: props.el,
      liveSocket: props.liveSocket,
      context: props.context,
    }}>
      {props.children}
    </LiveSolidJSContext.Provider>
  );
}

export function useLiveSolidJS(): LiveProps {
  const context = useContext(LiveSolidJSContext);
  if (!context) {
    throw new Error("useLiveSolidJS must be used within LiveSolidJSProvider");
  }
  return context;
}
