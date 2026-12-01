import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface FramedNoteSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { title: string } & FramedNoteSlots &
    Omit<PropsOf<"article">, "title" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ title, default$, class: className, style, ...attributes }) => {
  return (
    <article class={["framed-note", className]} style={style} {...attributes}>
      <header>{default$?.()}</header>
      <p>{title}</p>
      <footer>{default$?.()}</footer>
    </article>
  );
});
