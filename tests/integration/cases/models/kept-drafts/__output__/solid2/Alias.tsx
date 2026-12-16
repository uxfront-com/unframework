import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export interface AliasModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export default function Alias(
  props: AliasModels &
    Omit<ComponentProps<"input">, "value" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "value", "onValueChange");

  const [localValue, setLocalValue] = createState<string>("");
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: string) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  return (
    <input
      type="text"
      {...(isServer ? { value: untrack(value) } : {})}
      ref={modelText(value, setValue, { lazy: true })}
      {...others}
    />
  );
}
