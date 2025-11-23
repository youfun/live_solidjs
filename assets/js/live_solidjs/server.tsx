import { renderToString } from "solid-js/web";
import { JSX } from "solid-js";
import { getComponentTree } from "./utils";
import type { LiveProps } from "./index.d.mts";

interface Slots {
  default?: string;
  [key: string]: string | undefined;
}

interface ComponentMap {
  [key: string]: (props: any) => JSX.Element;
}

function getChildren(slots: Slots | undefined): (() => JSX.Element) | null {
  if (!slots?.default) {
    return null;
  }

  return () => (
    <div innerHTML={slots.default!.trim()} />
  );
}

function getEmptyHookMethods(): LiveProps {
  return {
    pushEvent: () => {},
    pushEventTo: () => {},
    handleEvent: () => "",
    removeHandleEvent: () => {},
    upload: () => {},
    uploadTo: () => {},
  };
}

export function getRender(components: ComponentMap) {
  return function render(name: string, props: Record<string, any>, slots: Slots | undefined): string {
    const Component = components[name];
    if (!Component) {
      throw new Error(`Component "${name}" not found`);
    }
    const children = getChildren(slots);
    const hookMethods = getEmptyHookMethods();
    const tree = getComponentTree(Component, props, hookMethods, children);

    // https://www.solidjs.com/docs/latest/api#rendertostring
    return renderToString(() => tree);
  };
}
