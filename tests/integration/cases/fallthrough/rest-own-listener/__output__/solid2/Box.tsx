import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface BoxEvents {
  onToggled?: () => void;
}

export default function Box(
  props: { label: string } & BoxEvents &
    Omit<ComponentProps<"input">, "label" | "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const rest = omit(props, "label", "onToggled", "class", "onChange");

  return (
    <input
      type="checkbox"
      class={props.class ? `box ${props.class}` : "box"}
      aria-label={props.label}
      title="Box's own"
      onChange={(event) => {
        props.onToggled?.();
        props.onChange?.(event);
      }}
      {...rest}
    />
  );
}
