import Late from "./Late";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { name: string } & Omit<PropsOf<typeof Late>, "name" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name, class: className, style, ...attributes }) => {
  return (
    <>
      <Late name={name} popover="auto" class={className} style={style} {...attributes} />
    </>
  );
});
