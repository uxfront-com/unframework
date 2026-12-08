import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";

export interface FieldModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export default function Field(
  props: { label: string; type: FieldType } & FieldModels &
    Omit<ComponentProps<"label">, "label" | "type" | "value" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["label", "type", "value", "onValueChange"]);

  const [localValue, setLocalValue] = createSignal<string>("");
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
        value={value()}
        onInput={(event) => setValue(event.currentTarget.value)}
      />
    </label>
  );
}
