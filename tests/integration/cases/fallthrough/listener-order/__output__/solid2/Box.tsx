import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface BoxEvents {
  onPress?: () => void;
}

export default function Box(
  props: { label: string } & BoxEvents &
    Omit<ComponentProps<"input">, "label" | "class" | "style" | "onClick"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onClick?: Extract<ComponentProps<"input">["onClick"], (event: never) => void>;
    },
) {
  const others = omit(props, "label", "onPress", "onClick");

  return (
    <input
      type="checkbox"
      aria-label={props.label}
      onClick={(event) => {
        props.onPress?.();
        props.onClick?.(event);
      }}
      {...others}
    />
  );
}
