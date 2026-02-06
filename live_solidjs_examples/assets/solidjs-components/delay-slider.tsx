import { Label } from "./ui/label";
import { createSignal, Show, onMount, lazy } from "solid-js";

const DualRangeSlider = lazy(() =>
  import("./ui/dual-range-slider").then((module) => ({
    default: module.DualRangeSlider,
  }))
);

function formatMilliseconds(ms: number): string {
// ... (skipping for brevity in search)
  return parts.join("");
}

type DelaySliderProps = {
  label: string;
  inputName: string;
  value: [number, number];
  min: number;
  max: number;
  step: number;
};

export const DelaySlider = (props: DelaySliderProps) => {
  const [values, setValues] = createSignal<[number, number]>(props.value);
  const [mounted, setMounted] = createSignal(false);
  
  onMount(() => {
    setMounted(true);
  });

  const handleValueChange = (newValues: number[]) => {
    if (newValues.length === 2) {
      setValues([newValues[0], newValues[1]]);
    }
  };

  return (
    <div class="w-full flex flex-col space-y-8">
      <Label>{props.label}</Label>
      <Show
        when={mounted()}
        fallback={<div class="h-6 w-full animate-pulse bg-slate-200 rounded" />}
      >
        <DualRangeSlider
          name={props.inputName}
          label={(value) => <span>{formatMilliseconds(value ?? 0)}</span>}
          value={values()}
          onValueChange={handleValueChange}
          min={props.min}
          max={props.max}
          step={props.step}
        />
      </Show>
    </div>
  );
};
