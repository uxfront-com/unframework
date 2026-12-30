import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface QuietLinkSlots {
  children?: JSX.Element;
}

export default function QuietLink(
  props: { label: string; href: string } & QuietLinkSlots &
    Omit<ComponentProps<"a">, "label" | "href" | "children" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["label", "href", "children", "class"]);

  return (
    <a
      class={props.class ? `page quiet ${props.class}` : "page quiet"}
      href={props.href}
      {...others}
    >
      {props.label}
      {props.children}
    </a>
  );
}
