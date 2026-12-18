import NameProvider from "./NameProvider";
import { type CSSProperties, type ClassList, type PropsOf, Slot, component$ } from "@qwik.dev/core";

export default component$<
  { name: string } & Omit<PropsOf<typeof NameProvider>, "name" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name, class: className, style, ...attributes }) => {
  return (
    <>
      <NameProvider name={name} class={className} style={style} {...attributes}>
        <div data-part="box">
          <Slot />
        </div>
      </NameProvider>
    </>
  );
});
