import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

export interface ModelFaderModels {
  value?: number;
  onValueChange?: (value: number) => void;
}

export default function ModelFader(
  props: ModelFaderModels &
    Omit<ComponentProps<"input">, "value" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["value", "onValueChange"]);

  const [localValue, setLocalValue] = createSignal<number>(0);
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: number) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  return (
    <input
      type="range"
      ref={modelText(value, setValue, { number: true })}
      {...others}
      value={untrack(value)}
    />
  );
}
