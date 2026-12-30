import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface ListingSlots {
  empty$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & ListingSlots &
    Omit<PropsOf<"section">, "label" | "empty$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, empty$, class: className, style, ...attributes }) => {
  return (
    <section class={["listing", className]} aria-label={label} style={style} {...attributes}>
      {empty$?.()}
    </section>
  );
});
