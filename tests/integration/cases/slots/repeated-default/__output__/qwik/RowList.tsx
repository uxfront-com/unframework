import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface RowListSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string; items: string[] } & RowListSlots &
    Omit<PropsOf<"ul">, "label" | "items" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, items, default$, class: className, style, ...attributes }) => {
  return (
    <ul class={["row-list", className]} aria-label={label} style={style} {...attributes}>
      {items.map((item) => (
        <li key={item}>
          {item} {default$?.()}
        </li>
      ))}
    </ul>
  );
});
