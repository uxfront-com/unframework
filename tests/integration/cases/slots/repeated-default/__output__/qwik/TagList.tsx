import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface TagListSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { ordered: boolean; label: string; items: string[] } & TagListSlots &
    Omit<
      PropsOf<"ol"> & PropsOf<"ul">,
      "ordered" | "label" | "items" | "default$" | "class" | "style"
    > & { class?: ClassList; style?: CSSProperties }
>(({ ordered, label, items, default$, class: className, style, ...attributes }) => {
  const Tag = ordered ? "ol" : "ul";

  return (
    <>
      <Tag class={["tag-list", className]} aria-label={label} style={style} {...attributes}>
        {items.map((item) => (
          <li key={item}>{default$?.() ?? item}</li>
        ))}
      </Tag>
    </>
  );
});
