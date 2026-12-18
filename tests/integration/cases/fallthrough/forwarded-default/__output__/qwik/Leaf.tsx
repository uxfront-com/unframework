import { type CSSProperties, type ClassList, type PropsOf, Slot, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"button">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <button type="button" data-part="leaf" class={className} style={style} {...attributes}>
      <Slot>Empty</Slot>
    </button>
  );
});
