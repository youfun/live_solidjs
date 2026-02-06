import { render, hydrate } from "solid-js/web";
import { JSX, createSignal, Accessor } from "solid-js";
import { createStore, reconcile, produce, SetStoreFunction } from "solid-js/store";
import { getComponentTree } from "./utils";
import { applyPatch, Operation } from "./jsonPatch";
import type { LiveProps, LiveSocket } from "./index.d.mts";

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
  _Component?: (props: Record<string, any>) => JSX.Element;
  _setProps?: SetStoreFunction<Record<string, any>>;
  _props?: Record<string, any>;
  _streamKeys?: Set<string>;
  _onceKeys?: Set<string>;
  _eventHandlers?: Record<string, (payload?: any) => void>;
  _dispose?: () => void;
  liveSocket?: LiveSocket;
  _context?: Accessor<Record<string, any>>;
  _setContext?: (val: Record<string, any>) => void;
}

interface ComponentMap {
  [key: string]: (props: Record<string, any>) => JSX.Element;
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

function getOnceProps(el: HTMLElement): Record<string, any> {
  return getAttributeJson(el, "data-props-once") || {};
}

function isOncePath(path: string, onceKeys?: Set<string>): boolean {
  if (!onceKeys || onceKeys.size === 0) return false;
  const [, key] = path.split("/");
  return Boolean(key) && onceKeys.has(key);
}

function getSlots(el: HTMLElement): Record<string, () => JSX.Element> {
  const dataSlots = getAttributeJson(el, "data-slots") || {};
  const result: Record<string, () => JSX.Element> = {};

  for (const [key, base64] of Object.entries(dataSlots)) {
    if (base64) {
      // Decode base64 and trim
      const html = atob(base64 as string).trim();
      result[key] = () => <div innerHTML={html} />;
    }
  }

  return result;
}

function getHookMethods(hook: SolidHookInstance): LiveProps {
  return {
    pushEvent: hook.pushEvent.bind(hook),
    pushEventTo: hook.pushEventTo.bind(hook),
    handleEvent: hook.handleEvent.bind(hook),
    removeHandleEvent: hook.removeHandleEvent.bind(hook),
    upload: hook.upload.bind(hook),
    uploadTo: hook.uploadTo.bind(hook),
    el: hook.el,
    liveSocket: hook.liveSocket!,
    get context() {
      return hook._context ? hook._context() : {};
    },
  };
}

function parseEventHandlers(
  handlers: Record<string, any>,
  pushEvent: (event: string, payload?: any, callback?: (reply: any) => void) => void
): Record<string, (payload?: any) => void> {
  const result: Record<string, (payload?: any) => void> = {};

  const resolvePayload = (template: any, payload: any) => {
    if (payload === undefined) {
      return template;
    }

    if (template === undefined || template === null) {
      return payload;
    }

    if (template === "$event") {
      return payload;
    }

    if (typeof template === "object" && !Array.isArray(template)) {
      let hasEventToken = false;
      const next: Record<string, any> = {};

      for (const [key, value] of Object.entries(template)) {
        if (value === "$event") {
          next[key] = payload;
          hasEventToken = true;
        } else {
          next[key] = value;
        }
      }

      if (hasEventToken) {
        return next;
      }

      if (payload && typeof payload === "object" && !Array.isArray(payload)) {
        return { ...template, ...payload };
      }
    }

    return payload;
  };

  const pushWithPayload = (event: string, template: any, payload: any) => {
    const resolved = resolvePayload(template, payload);
    if (resolved === undefined) {
      pushEvent(event);
      return;
    }

    pushEvent(event, resolved);
  };

  for (const [key, value] of Object.entries(handlers)) {
    // Normalize event name: "s-on:click" -> "onClick"
    const eventName = key
      .replace(/^s-on:/, '')
      .replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    const handlerName = `on${eventName.charAt(0).toUpperCase()}${eventName.slice(1)}`;

    if (typeof value === 'string') {
      // Simple string: push event with that name
      result[handlerName] = (payload?: any) => {
        pushWithPayload(value, undefined, payload);
      };
    } else if (Array.isArray(value)) {
      // Phoenix JS.ops array format: [["push", {event: "...", value: {...}}], ...]
      result[handlerName] = (payload?: any) => {
        for (const op of value) {
          if (Array.isArray(op) && op.length >= 2) {
            const [opName, opData] = op;
            if (opName === 'push' && opData && typeof opData === 'object') {
              // Phoenix JS.push() format: ["push", {event: "event_name", value: {...}}]
              pushWithPayload(opData.event, opData.value, payload);
            }
          }
        }
      };
    } else if (typeof value === 'object' && value !== null) {
      // Object with event/payload structure
      if (value.event) {
        result[handlerName] = (payload?: any) => {
          pushWithPayload(value.event, value.payload, payload);
        };
      }
    }
  }

  return result;
}

export function getHooks(components: ComponentMap): { SolidHook: ViewHook } {
  const SolidHook: Partial<SolidHookInstance> = {
    mounted(this: SolidHookInstance) {
      const debug = this.el.getAttribute("data-debug") === "true";
      const componentName = this.el.getAttribute("data-name");
      if (!componentName) {
        throw new Error("Component name must be provided");
      }

      this._Component = components[componentName];

      // Initialize reactive context
      const [context, setContext] = createSignal(getAttributeJson(this.el, "data-context") || {});
      this._context = context;
      this._setContext = setContext;

      const initialProps = getAttributeJson(this.el, "data-props");
      const onceProps = getOnceProps(this.el);
      this._onceKeys = new Set(Object.keys(onceProps));
      const hookMethods = getHookMethods(this);

      if (debug) {
        console.group(`[LiveSolidJS] 🚀 Mounted: ${componentName}`);
        console.log("Initial Props:", initialProps);
        console.groupEnd();
      }

      // Parse event handlers BEFORE creating the store
      const eventHandlersRaw = getAttributeJson(this.el, "data-event-handlers");
      const eventHandlerProps = parseEventHandlers(eventHandlersRaw, this.pushEvent.bind(this));
      
      // Store parsed handlers for updates
      this._eventHandlers = eventHandlerProps;

      // Get slots
      const slots = getSlots(this.el);
      const { default: children, ...namedSlots } = slots;

      // ✅ Merge event handlers, named slots, and children into initial props
      const propsWithHandlers = { 
        ...initialProps,
        ...onceProps,
        ...eventHandlerProps,
        ...namedSlots,
        children: children || []
      };

      // Create a store for reactive props
      const [props, setProps] = createStore(propsWithHandlers);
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
      if (initialStreamsDiff.length > 0) {
        this._setProps!(produce((draft) => {
          applyPatch(draft, initialStreamsDiff);
        }));
      }

      const isSSR = this.el.hasAttribute("data-ssr");

      // Find or create the render target (the inner div with phx-update="ignore")
      let renderTarget = this.el.querySelector('[phx-update="ignore"]') as HTMLElement;
      if (!renderTarget) {
        renderTarget = this.el;
      }

      // ✅ Create component tree
      const createTree = () => getComponentTree(
        this._Component!,
        props,
        hookMethods
      );

      if (isSSR) {
        this._dispose = hydrate(createTree, renderTarget);
      } else {
        this._dispose = render(createTree, renderTarget);
      }
    },

    updated(this: SolidHookInstance) {
      if (this._setProps) {
        const debug = this.el.getAttribute("data-debug") === "true";
        const componentName = this.el.getAttribute("data-name");

        if (debug) {
          console.group(`[LiveSolidJS] ⚡ Updated: ${componentName} @ ${new Date().toLocaleTimeString()}`);
        }

        // Update context
        if (this._setContext) {
          this._setContext(getAttributeJson(this.el, "data-context") || {});
        }

        // Update slots (Phase 1: Multi-slot support)
        const slots = getSlots(this.el);
        const { default: children, ...namedSlots } = slots;
        
        // Update slots in the store
        const slotsToUpdate = { ...namedSlots, children: children || [] };
        this._setProps!(slotsToUpdate);

        // Get streams diff before updating props
        const streamsDiff = getDiff(this.el, "data-streams-diff");
        
        if (debug && streamsDiff.length > 0) {
          console.log("Stream Patches:", streamsDiff);
        }

        // Update stream keys tracking
        streamsDiff.forEach(op => {
          const parts = op.path.split('/');
          if (parts.length > 1) {
            this._streamKeys!.add(parts[1]);
          }
        });

        // Handle props diff
        const propsDiffAttr = this.el.getAttribute("data-props-diff");
        
        if (propsDiffAttr && propsDiffAttr !== "null") {
          const propsDiff = JSON.parse(propsDiffAttr);
          
          if (propsDiff && propsDiff.length > 0) {
            if (debug) {
              console.log("Property Patches:", propsDiff);
            }
            // Apply props diff using JSON patch
            const patches = propsDiff.map(([op, path, value]: [string, string, any]) => ({
              op,
              path,
              value,
            }));

            // Filter out patches that target "once" props
            const filteredPatches = patches.filter(patch => !isOncePath(patch.path, this._onceKeys));
            
            if (filteredPatches.length > 0) {
              this._setProps!(produce((draft) => {
                applyPatch(draft, filteredPatches);
              }));
            }
          }
        } else {
          // Full props update (fallback for compatibility or when diff is not available)
          const newPropsAttr = this.el.getAttribute("data-props");
          const newProps = newPropsAttr ? JSON.parse(newPropsAttr) : {};

          if (debug && Object.keys(newProps).length > 0) {
            console.log("Full Props Sync:", newProps);
          }

          // Strategy: only update non-stream props individually
          // Stream props are ONLY updated via applyPatch to preserve accumulation
          for (const key in newProps) {
            if (!this._streamKeys!.has(key) && !this._onceKeys?.has(key)) {
              this._setProps!(key, newProps[key]);
            }
          }
        }

        // Always apply streams diff if present
        if (streamsDiff.length > 0) {
          this._setProps!(produce((draft) => {
            applyPatch(draft, streamsDiff);
          }));
        }

        if (debug) {
          console.groupEnd();
        }
      }
    },

    destroyed(this: SolidHookInstance) {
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
