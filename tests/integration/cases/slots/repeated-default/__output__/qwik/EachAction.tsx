import EachSlot from "./EachSlot";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface EachActionSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { href?: string; items: string[] } & EachActionSlots &
    Omit<PropsOf<"a"> & PropsOf<"button">, "href" | "items" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ href, items, default$, class: className, style, ...attributes }) => {
  const Tag = href ? "a" : "button";

  return (
    <>
      <Tag href={Tag === "a" ? href : undefined} class={className} style={style} {...attributes}>
        <EachSlot
          items={items}
          row$={({ item }) => <span class="each-fill">{default$?.() ?? item}</span>}
        />
      </Tag>
    </>
  );
});
