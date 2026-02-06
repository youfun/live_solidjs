import { JSX } from "solid-js";

export function Slot(props: { 
  children?: () => JSX.Element,
  header?: () => JSX.Element,
  footer?: () => JSX.Element
}) {
  return (
    <div class="flex flex-col border p-4 rounded-lg shadow-sm bg-white">
      {props.header?.()}
      <div class="my-4">
        {props.children?.()}
      </div>
      {props.footer?.()}
    </div>
  );
}
