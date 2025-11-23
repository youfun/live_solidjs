import { JSX, For, splitProps } from "solid-js";
import { cn } from "../lib/utils";

interface DualRangeSliderProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  labelPosition?: "top" | "bottom";
  label?: (value: number | undefined) => JSX.Element;
  value: [number, number];
  onValueChange?: (values: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
}

export const DualRangeSlider = (props: DualRangeSliderProps) => {
  const [local, others] = splitProps(props, [
    "class",
    "label",
    "labelPosition",
    "value",
    "onValueChange",
    "min",
    "max",
    "step",
  ]);

  const labelPosition = local.labelPosition ?? "top";
  const [minVal, maxVal] = local.value;

  return (
    <div
      class={cn(
        "relative flex w-full touch-none select-none items-center gap-2",
        local.class
      )}
    >
      <input
        type="range"
        min={local.min ?? 0}
        max={local.max ?? 100}
        step={local.step ?? 1}
        value={minVal}
        onInput={(e) => {
          const newMin = parseInt(e.currentTarget.value);
          local.onValueChange?.([newMin, maxVal]);
        }}
        class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
        {...others}
      />
      <input
        type="range"
        min={local.min ?? 0}
        max={local.max ?? 100}
        step={local.step ?? 1}
        value={maxVal}
        onInput={(e) => {
          const newMax = parseInt(e.currentTarget.value);
          local.onValueChange?.([minVal, newMax]);
        }}
        class="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
        {...others}
      />
    </div>
  );
};

DualRangeSlider.displayName = "DualRangeSlider";

