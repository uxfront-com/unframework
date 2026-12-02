import { type CSSProperties, type ClassList, type PropsOf, Slot, component$ } from "@qwik.dev/core";

export default component$<
  { items: string[] } & Omit<PropsOf<"p">, "items" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ items, class: className, style, ...attributes }) => {
  return (
    <p class={["plain", className]} style={style} {...attributes}>
      {items.join(", ")} <Slot />
    </p>
  );
});
