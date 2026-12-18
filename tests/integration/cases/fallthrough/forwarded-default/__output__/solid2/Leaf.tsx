import type { ComponentProps, JSX } from "@solidjs/web";
import { children, omit } from "solid-js";

export interface LeafSlots {
  children?: JSX.Element;
}

export default function Leaf(
  props: LeafSlots &
    Omit<ComponentProps<"button">, "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "children");

  const content = children(() => props.children);
  return (
    <button type="button" data-part="leaf" {...others}>
      {content() ?? "Empty"}
    </button>
  );
}
