import fs from "fs";
import { resolve, basename } from "path";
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

type Manifest = Record<string, string[]>;

function getSlots(slots: Slots | undefined): Record<string, () => JSX.Element> {
  const result: Record<string, () => JSX.Element> = {};
  if (!slots) return result;

  for (const [key, html] of Object.entries(slots)) {
    if (html) {
      result[key] = () => <div innerHTML={html.trim()} />;
    }
  }

  return result;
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

export const getRender = (components: ComponentMap, manifest: Manifest = {}) => {
  return function render(name: string, props: Record<string, any>, slots: Slots | undefined): string {
    const Component = components[name];
    if (!Component) {
      throw new Error(`Component "${name}" not found`);
    }

    const allSlots = getSlots(slots);
    const { default: children, ...namedSlots } = allSlots;

    const hookMethods = getEmptyHookMethods();
    
    // Merge named slots and children into props
    const propsWithSlots = {
      ...props,
      ...namedSlots,
      children: children || []
    };

    const tree = getComponentTree(Component, propsWithSlots, hookMethods);

    // https://www.solidjs.com/docs/latest/api#rendertostring
    const html = renderToString(() => tree);

    // For SolidJS, we don't have built-in module tracking in sync renderToString.
    // However, we can at least preload the main component's assets.
    // The component name usually matches the entry in the manifest.
    const preloadLinks = renderPreloadLinks([name], manifest);

    return preloadLinks + "<!-- preload -->" + html;
  };
};

/**
 * Loads the manifest file from the given path.
 */
export const loadManifest = (path: string): Record<string, string[]> => {
  try {
    const content = fs.readFileSync(resolve(path), "utf-8");
    return JSON.parse(content);
  } catch (e) {
    return {};
  }
};

function renderPreloadLinks(modules: string[], manifest: Manifest) {
  let links = "";
  const seen = new Set();
  modules.forEach((id: string) => {
    const files = manifest[id];
    if (files) {
      files.forEach(file => {
        if (!seen.has(file)) {
          seen.add(file);
          const filename = basename(file);
          if (manifest[filename]) {
            for (const depFile of manifest[filename]) {
              links += renderPreloadLink(depFile);
              seen.add(depFile);
            }
          }
          links += renderPreloadLink(file);
        }
      });
    }
  });
  return links;
}

function renderPreloadLink(file: string) {
  if (file.endsWith(".js")) {
    return `<link rel="modulepreload" crossorigin href="${file}">`;
  } else if (file.endsWith(".css")) {
    return `<link rel="stylesheet" href="${file}">`;
  } else if (file.endsWith(".woff")) {
    return ` <link rel="preload" href="${file}" as="font" type="font/woff" crossorigin>`;
  } else if (file.endsWith(".woff2")) {
    return ` <link rel="preload" href="${file}" as="font" type="font/woff2" crossorigin>`;
  } else if (file.endsWith(".gif")) {
    return ` <link rel="preload" href="${file}" as="image" type="image/gif">`;
  } else if (file.endsWith(".jpg") || file.endsWith(".jpeg")) {
    return ` <link rel="preload" href="${file}" as="image" type="image/jpeg">`;
  } else if (file.endsWith(".png")) {
    return ` <link rel="preload" href="${file}" as="image" type="image/png">`;
  } else {
    return "";
  }
}
