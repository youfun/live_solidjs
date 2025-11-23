import { JSX } from "solid-js";
import { LiveSolidJSProvider } from "./context";
import type { LiveProps } from "./index.d.mts";

export function getComponentTree(
  Component: (props: any) => JSX.Element,
  props: Record<string, any>,
  hookMethods: LiveProps,
  children: (() => JSX.Element) | JSX.Element
): JSX.Element {
  return (
    <LiveSolidJSProvider {...hookMethods}>
      <Component {...props}>
        {children}
      </Component>
    </LiveSolidJSProvider>
  );
}
