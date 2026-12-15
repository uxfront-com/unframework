import LateInput from "./LateInput";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<typeof LateInput>, "class" | "style" | "hint"> &
    Partial<Pick<PropsOf<typeof LateInput>, "hint">> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <>
      <LateInput hint="Late" popovertarget="tips" class={className} style={style} {...attributes} />
    </>
  );
});
