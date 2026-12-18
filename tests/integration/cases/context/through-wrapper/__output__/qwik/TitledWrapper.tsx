import NameProvider from "./NameProvider";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface TitledWrapperSlots {
  title$?: QRL<() => JSXOutput>;
}

export default component$<
  { name: string } & TitledWrapperSlots &
    Omit<PropsOf<typeof NameProvider>, "name" | "title$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name, title$, class: className, style, ...attributes }) => {
  return (
    <>
      <NameProvider name={name} title$={title$} class={className} style={style} {...attributes} />
    </>
  );
});
