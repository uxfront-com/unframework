import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PageButtonEvents {
  onPick?: () => void;
}

export interface PageButtonSlots {
  children?: JSX.Element;
}

export default function PageButton(
  props: { label: string } & PageButtonEvents &
    PageButtonSlots &
    Omit<ComponentProps<"button">, "label" | "children" | "class" | "style" | "onClick"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onClick?: Extract<ComponentProps<"button">["onClick"], (event: never) => void>;
    },
) {
  const others = omit(props, "label", "onPick", "children", "class", "onClick");

  return (
    <button
      type="button"
      class={props.class ? `page ${props.class}` : "page"}
      onClick={(event) => {
        props.onPick?.();
        props.onClick?.(event);
      }}
      {...others}
    >
      {props.label}
      {props.children}
    </button>
  );
}
