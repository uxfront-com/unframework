import Leaf from "./Leaf";
import { type CSSProperties, type ClassList, type PropsOf, Slot, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<typeof Leaf>, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <>
      <Leaf class={["from-forward", className]} style={style} {...attributes}>
        <Slot />
      </Leaf>
    </>
  );
});
