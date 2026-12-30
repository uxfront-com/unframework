import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface ListingSlots {
  empty?: JSX.Element;
}

export default function Listing(
  props: { label: string } & ListingSlots &
    Omit<ComponentProps<"section">, "label" | "empty" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "empty", "class");

  return (
    <section
      class={props.class ? `listing ${props.class}` : "listing"}
      aria-label={props.label}
      {...others}
    >
      {props.empty}
    </section>
  );
}
