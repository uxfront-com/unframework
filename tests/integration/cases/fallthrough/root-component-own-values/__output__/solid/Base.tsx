import type { Tone } from "./tone";
import { type ComponentProps, type JSX, createSignal, mergeProps, splitProps } from "solid-js";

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
    Omit<ComponentProps<"button">, "text" | "tone" | "onClick" | "value" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const props = mergeProps(
    { tone: "plain" } satisfies Partial<{ text: string; tone?: Tone }>,
    rawProps,
  );
  const [, others] = splitProps(props, [
    "text",
    "tone",
    "onClick",
    "value",
    "onValueChange",
    "class",
  ]);

  const [localValue, setLocalValue] = createSignal<string>("idle");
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
