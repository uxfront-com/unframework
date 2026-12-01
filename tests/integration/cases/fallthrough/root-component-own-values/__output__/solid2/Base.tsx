import { createState } from "./_unframework/createState";
import type { Tone } from "./tone";
import type { ComponentProps, JSX } from "@solidjs/web";
import { merge, omit } from "solid-js";

export interface BaseEvents {
  onClick?: (count: number) => void;
}

export interface BaseModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export default function Base(
  rawProps: { text: string; tone?: Tone } & BaseEvents &
    BaseModels &
    Omit<ComponentProps<"button">, "text" | "tone" | "onClick" | "value" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const props = merge(rawProps, {
    get tone() {
      return rawProps.tone === undefined ? "plain" : rawProps.tone;
    },
  });
  const others = omit(props, "text", "tone", "onClick", "value", "onValueChange", "class");

  const [localValue, setLocalValue] = createState<string>("idle");
  const value = () => (props.value === undefined ? localValue() : props.value);

  function setValue(next: string) {
    setLocalValue(next);
    props.onValueChange?.(next);
  }

  function press() {
    setValue("pressed");
    props.onClick?.(42);
  }

  return (
    <button
      type="button"
      class={props.class ? `base own ${props.class}` : "base own"}
      data-tone={props.tone}
      onClick={press}
      {...others}
    >
      {props.text}: {value()}
    </button>
  );
}
