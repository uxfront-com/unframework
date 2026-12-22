import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";

export interface FieldModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export default function Field(
  props: { label: string; type: FieldType } & FieldModels &
    Omit<ComponentProps<"label">, "label" | "type" | "value" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "type", "value", "onValueChange");

  const [localValue, setLocalValue] = createState<string>("");
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: string) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  return (
    <label {...others}>
      {props.label}{" "}
      <input
        type={props.type}
        value={/* @static */ untrack(value)}
        ref={modelText(value, setValue, {})}
      />
    </label>
  );
}
