import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface MemoSlots {
  title$?: QRL<() => JSXOutput>;
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & MemoSlots &
    Omit<PropsOf<"section">, "label" | "title$" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, title$, default$, class: className, style, ...attributes }) => {
  return (
    <section class={["memo", className]} aria-label={label} style={style} {...attributes}>
      <>{title$ ? <header class="title">{title$?.()}</header> : null}</>
      {default$ ? <div class="body">{default$?.()}</div> : <p>Empty memo</p>}
    </section>
  );
});
