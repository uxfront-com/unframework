import { type ComponentProps, type JSX, children, splitProps } from "solid-js";

export interface LeafSlots {
  children?: JSX.Element;
}

export default function Leaf(
  props: LeafSlots &
    Omit<ComponentProps<"button">, "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["children"]);

  const content = children(() => props.children);
  return (
    <button type="button" data-part="leaf" {...others}>
      {content() ?? "Empty"}
    </button>
  );
}
