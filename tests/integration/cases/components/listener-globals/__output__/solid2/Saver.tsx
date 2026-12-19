import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface SaverEvents {
  onSave?: (label: string) => void;
}

export default function Saver(
  props: { label: string } & SaverEvents &
    Omit<ComponentProps<"button">, "label" | "class" | "style" | "onClick"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onClick?: Extract<ComponentProps<"button">["onClick"], (event: never) => void>;
    },
) {
  const others = omit(props, "label", "onSave", "onClick");

  return (
    <button
      type="button"
      onClick={(event) => {
        props.onSave?.(props.label);
        props.onClick?.(event);
      }}
      {...others}
    >
      {props.label}
    </button>
  );
}
