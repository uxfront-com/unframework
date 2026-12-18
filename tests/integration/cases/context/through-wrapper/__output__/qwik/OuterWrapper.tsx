import NameWrapper from "./NameWrapper";
import { type CSSProperties, type ClassList, type PropsOf, Slot, component$ } from "@qwik.dev/core";

export default component$<
  { name: string } & Omit<PropsOf<typeof NameWrapper>, "name" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name, class: className, style, ...attributes }) => {
  return (
    <>
      <NameWrapper name={name} class={className} style={style} {...attributes}>
        <div data-part="outer">
          <Slot />
        </div>
      </NameWrapper>
    </>
  );
});
