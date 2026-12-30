import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { page: number; active: "true" | "false" } & Omit<
    PropsOf<"button">,
    "page" | "active" | "class" | "style"
  > & { class?: ClassList; style?: CSSProperties }
>(({ page, active, class: className, style, ...attributes }) => {
  return (
    <button
      type="button"
      class={["trail-button", className]}
      data-active={active}
      style={style}
      {...attributes}
    >{`Page ${page}`}</button>
  );
});
