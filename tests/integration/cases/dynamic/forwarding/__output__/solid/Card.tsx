import { type ComponentProps, type JSX, children, splitProps } from "solid-js";

export interface CardSlots {
  title?: JSX.Element;
  children?: JSX.Element;
}

export default function Card(
  props: CardSlots &
    Omit<ComponentProps<"div">, "title" | "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["title", "children", "class"]);

  const content = children(() => props.children);
  return (
    <div class={props.class ? `card ${props.class}` : "card"} {...others}>
      <h3>{props.title ?? "Untitled"}</h3>
      {content() ?? "No body"}
    </div>
  );
}
