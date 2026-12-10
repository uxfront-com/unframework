import Memo from "./Memo";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface RelaySlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & RelaySlots &
    Omit<PropsOf<typeof Memo>, "label" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, default$, class: className, style, ...attributes }) => {
  return (
    <>
      <Memo label={label} default$={default$} class={className} style={style} {...attributes} />
    </>
  );
});
