import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, splitProps, untrack } from "solid-js";

export interface AliasModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export default function Alias(
  props: AliasModels &
    Omit<ComponentProps<"input">, "value" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["value", "onValueChange"]);

  const [localValue, setLocalValue] = createSignal<string>("");
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: string) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  return (
    <input
      type="text"
      value={untrack(value)}
      ref={modelText(value, setValue, { lazy: true })}
      {...others}
    />
  );
}
