import Memo from "./Memo";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface TitledSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & TitledSlots &
    Omit<PropsOf<typeof Memo>, "label" | "default$" | "class" | "style" | "title$"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, default$, class: className, style, ...attributes }) => {
  return (
    <>
      <Memo label={label} title$={default$} class={className} style={style} {...attributes} />
    </>
  );
});
