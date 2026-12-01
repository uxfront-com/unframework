import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface PlainSlots {
  children?: JSX.Element;
}

export default function Plain(
  props: { items: string[] } & PlainSlots &
    Omit<ComponentProps<"p">, "items" | "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["items", "children", "class"]);

  return (
    <p class={props.class ? `plain ${props.class}` : "plain"} {...others}>
      {props.items.join(", ")} {props.children}
    </p>
  );
}
