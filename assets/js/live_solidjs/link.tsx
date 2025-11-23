import { createMemo, JSX, mergeProps } from "solid-js";
import type { LinkProps } from "./index.d.mts";

/**
 * Phoenix LiveView Link component for SolidJS
 * 
 * Handles different types of navigation in Phoenix LiveView:
 * - href: Traditional browser navigation (full page reload)
 * - patch: Patches the current LiveView (calls handle_params)
 * - navigate: Navigates to a different LiveView within the same live_session
 * - replace: Whether to replace or push browser history
 */
export function Link(props: LinkProps): JSX.Element {
  const linkAttrs = createMemo(() => {
    if (!props.patch && !props.navigate) {
      return {
        href: props.href || "#",
      };
    }

    return {
      href: (props.navigate ? props.navigate : props.patch) || "#",
      "data-phx-link": props.navigate ? "redirect" : "patch",
      "data-phx-link-state": props.replace ? "replace" : "push",
    };
  });

  return (
    <a {...props} {...linkAttrs()}>
      {props.children}
    </a>
  );
}
