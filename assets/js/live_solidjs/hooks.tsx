import { render, hydrate } from "solid-js/web";
import { JSX } from "solid-js";
import { createStore, reconcile, produce, SetStoreFunction } from "solid-js/store";
import { getComponentTree } from "./utils";
import { applyPatch, Operation } from "./jsonPatch";
import type { LiveProps } from "./index.d.mts";

// Phoenix LiveView Hook interface
interface ViewHook {
  el: HTMLElement;
  pushEvent: LiveProps["pushEvent"];
  pushEventTo: LiveProps["pushEventTo"];
  handleEvent: LiveProps["handleEvent"];
  removeHandleEvent: LiveProps["removeHandleEvent"];
  upload: LiveProps["upload"];
  uploadTo: LiveProps["uploadTo"];
  mounted?: () => void;
  updated?: () => void;
  destroyed?: () => void;
}

interface SolidHookInstance extends ViewHook {
  _Component?: (props: any) => JSX.Element;
  _setProps?: SetStoreFunction<Record<string, any>>;
  _props?: Record<string, any>;
  _streamKeys?: Set<string>;
  _dispose?: () => void;
}

interface ComponentMap {
  [key: string]: (props: any) => JSX.Element;
}

function getAttributeJson(el: HTMLElement, attributeName: string): Record<string, any> {
  const data = el.getAttribute(attributeName);
  return data ? JSON.parse(data) : {};
}

function getDiff(el: HTMLElement, attributeName: string): Operation[] {
  const dataDiff = getAttributeJson(el, attributeName) || [];
  return dataDiff.map(([op, path, value]: [string, string, any]) => ({
    op,
    path,
    value,
  }));
}

function getChildren(hook: SolidHookInstance): (() => JSX.Element) | [] {
  const dataSlots = getAttributeJson(hook.el, "data-slots");

  if (!dataSlots?.default) {
    return [];
  }

  return () => (
    <div innerHTML={atob(dataSlots.default).trim()} />
  );
}

function getHookMethods(hook: SolidHookInstance): LiveProps {
  return {
    pushEvent: hook.pushEvent.bind(hook),
    pushEventTo: hook.pushEventTo.bind(hook),
    handleEvent: hook.handleEvent.bind(hook),
    removeHandleEvent: hook.removeHandleEvent.bind(hook),
    upload: hook.upload.bind(hook),
    uploadTo: hook.uploadTo.bind(hook),
  };
}

export function getHooks(components: ComponentMap): { SolidHook: ViewHook } {
  const SolidHook: any = {
    mounted() {
      const componentName = this.el.getAttribute("data-name");
      if (!componentName) {
        throw new Error("Component name must be provided");
      }

      this._Component = components[componentName];

      const initialProps = getAttributeJson(this.el, "data-props");
      const hookMethods = getHookMethods(this);

      // Create a store for reactive props
      const [props, setProps] = createStore(initialProps);
      this._setProps = setProps;
      this._props = props;

      // Initialize stream keys tracking
      this._streamKeys = new Set();
      const initialStreamsDiff = getDiff(this.el, "data-streams-diff");

      initialStreamsDiff.forEach(op => {
        const parts = op.path.split('/');
        if (parts.length > 1) {
          this._streamKeys!.add(parts[1]);
        }
      });

      // Apply initial stream diff if present
      applyPatch(props, initialStreamsDiff);

      const isSSR = this.el.hasAttribute("data-ssr");

      const tree = getComponentTree(
        this._Component!,
        props,
        hookMethods,
        getChildren(this),
      );

      // Find or create the render target (the inner div with phx-update="ignore")
      let renderTarget = this.el.querySelector('[phx-update="ignore"]') as HTMLElement;
      if (!renderTarget) {
        renderTarget = this.el;
      }

      if (isSSR) {
        this._dispose = hydrate(() => tree, renderTarget);
      } else {
        this._dispose = render(() => tree, renderTarget);
      }
    },

    updated() {
      if (this._setProps) {
        // Get streams diff before updating props
        const streamsDiff = getDiff(this.el, "data-streams-diff");
        // Update stream keys tracking
        streamsDiff.forEach(op => {
          const parts = op.path.split('/');
          if (parts.length > 1) {
            this._streamKeys!.add(parts[1]);
          }
        });

        const newPropsAttr = this.el.getAttribute("data-props");

        // Parse new props if available
        const newProps = newPropsAttr ? JSON.parse(newPropsAttr) : {};

        // Strategy: only update non-stream props individually
        // Stream props are ONLY updated via applyPatch to preserve accumulation
        
        // Update non-stream props individually to avoid affecting stream fields
        for (const key in newProps) {
          if (!this._streamKeys!.has(key)) {
            this._setProps!(key, newProps[key]);
          }
        }

        // Always apply streams diff if present (this is the ONLY way streams are updated)
        if (streamsDiff.length > 0) {
          // Use produce to apply patch with proper reactivity
          this._setProps!(produce((draft) => {
            // applyPatch modifies in-place, which works within produce
            applyPatch(draft, streamsDiff);
          }));
        }
      }
    },

    destroyed() {
      if (this._dispose) {
        window.addEventListener(
          "phx:page-loading-stop",
          () => this._dispose!(),
          { once: true },
        );
      }
    },
  };

  return { SolidHook };
}
