import Leaf from "./Leaf";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface ForwardSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  ForwardSlots &
    Omit<PropsOf<typeof Leaf>, "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ default$, class: className, style, ...attributes }) => {
  return (
    <>
      {default$ ? (
        <Leaf class={["from-forward", className]} style={style} {...attributes}>
          {default$?.()}
        </Leaf>
      ) : (
        <Leaf class={["from-forward", className]} style={style} {...attributes} />
      )}
    </>
  );
});
