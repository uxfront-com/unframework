import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface RowsSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { items: string[] } & RowsSlots &
    Omit<PropsOf<"ul">, "items" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ items, default$, class: className, style, ...attributes }) => {
  return (
    <ul class={["rows", className]} aria-label="Rows" style={style} {...attributes}>
      {items.map((item) => (
        <li key={item}>
          {item} {default$?.()}
        </li>
      ))}
    </ul>
  );
});
