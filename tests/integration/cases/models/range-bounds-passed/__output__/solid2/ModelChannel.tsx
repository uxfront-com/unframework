import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";

interface ModelChannelProps {
  name: string;
}

export interface ModelChannelModels {
  value?: number;
  onValueChange?: (value: number) => void;
}

export default function ModelChannel(
  props: ModelChannelProps &
    ModelChannelModels &
    Omit<ComponentProps<"input">, "name" | "value" | "class" | "style" | "onChange" | "ref"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    } & Pick<ComponentProps<"label">, "ref">,
) {
  const rest = omit(omit(props, "name", "value", "onValueChange", "ref", "onChange"), (name) =>
    String(name).startsWith("data-uf-"),
  );

  const [localValue, setLocalValue] = createState<number>(0);
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: number) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  return (
    <label {...scopeAttributes(props)} ref={props.ref}>
      {props.name}{" "}
      <input
        type="range"
        value={untrack(value)}
        ref={[
          modelText(value, setValue, { number: true }),
          (element) =>
            element.addEventListener("change", (event) =>
              props.onChange?.(event as Parameters<NonNullable<typeof props.onChange>>[0]),
            ),
        ]}
        {...rest}
      />
    </label>
  );
}
