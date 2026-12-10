import type { ComponentProps, JSX } from "@solidjs/web";
import { children, omit } from "solid-js";

export interface CardSlots {
  title?: JSX.Element;
  children?: JSX.Element;
}

export default function Card(
  props: CardSlots &
    Omit<ComponentProps<"div">, "title" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "title", "children", "class");

  const content = children(() => props.children);
  return (
    <div class={props.class ? `card ${props.class}` : "card"} {...others}>
      <h3>{props.title ?? "Untitled"}</h3>
      {content() ?? "No body"}
    </div>
  );
}
