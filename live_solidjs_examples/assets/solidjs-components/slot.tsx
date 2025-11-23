import { JSX } from "solid-js";

export function Slot({ children }: { children: JSX.Element }) {
  return <div class="flex">{children}</div>;
}
