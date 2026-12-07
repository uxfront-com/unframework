import Toggle from "./Toggle";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { label: string } & Omit<PropsOf<typeof Toggle>, "label" | "class" | "style" | "size"> &
    Partial<Pick<PropsOf<typeof Toggle>, "size">> & { class?: ClassList; style?: CSSProperties }
>(({ label, class: className, style, ...attributes }) => {
  return (
    <>
      <Toggle
        size="lg"
        label={label}
        class={["primary", className]}
        style={style}
        {...attributes}
      />
    </>
  );
});
