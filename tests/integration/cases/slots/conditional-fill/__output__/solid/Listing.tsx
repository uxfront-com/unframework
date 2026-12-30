import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface ListingSlots {
  empty?: JSX.Element;
}

export default function Listing(
  props: { label: string } & ListingSlots &
    Omit<ComponentProps<"section">, "label" | "empty" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["label", "empty", "class"]);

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
