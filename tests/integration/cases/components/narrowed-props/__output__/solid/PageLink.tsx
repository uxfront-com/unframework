import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface PageLinkSlots {
  children?: JSX.Element;
}

export default function PageLink(
  props: { label: string; href: string } & PageLinkSlots &
    Omit<ComponentProps<"a">, "label" | "href" | "children" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["label", "href", "children", "class"]);

  return (
    <a class={props.class ? `page ${props.class}` : "page"} href={props.href} {...others}>
      {props.label}
      {props.children}
    </a>
  );
}
