import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface CaptionSlots {
  default$?: QRL<(props: { text: string }) => JSXOutput>;
  hint$?: QRL<(props: { text: string }) => JSXOutput>;
}

export default component$<
  { text: string } & CaptionSlots &
    Omit<PropsOf<"p">, "text" | "default$" | "hint$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ text, default$, hint$, class: className, style, ...attributes }) => {
  return (
    <p class={["caption", className]} style={style} {...attributes}>
      <span class="caption-text">{default$?.({ text })}</span> <small>{hint$?.({ text })}</small>
    </p>
  );
});
