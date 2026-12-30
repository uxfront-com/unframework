import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PageLinkSlots {
  children?: JSX.Element;
}

export default function PageLink(
  props: { label: string; href: string } & PageLinkSlots &
    Omit<ComponentProps<"a">, "label" | "href" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "href", "children", "class");

  return (
    <a class={props.class ? `page ${props.class}` : "page"} href={props.href} {...others}>
      {props.label}
      {props.children}
    </a>
  );
}
