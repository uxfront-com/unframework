import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PlainSlots {
  children?: JSX.Element;
}

export default function Plain(
  props: { items: string[] } & PlainSlots &
    Omit<ComponentProps<"p">, "items" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "items", "children", "class");

  return (
    <p class={props.class ? `plain ${props.class}` : "plain"} {...others}>
      {props.items.join(", ")} {props.children}
    </p>
  );
}
