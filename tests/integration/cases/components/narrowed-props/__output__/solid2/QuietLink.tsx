import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface QuietLinkSlots {
  children?: JSX.Element;
}

export default function QuietLink(
  props: { label: string; href: string } & QuietLinkSlots &
    Omit<ComponentProps<"a">, "label" | "href" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "href", "children", "class");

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
