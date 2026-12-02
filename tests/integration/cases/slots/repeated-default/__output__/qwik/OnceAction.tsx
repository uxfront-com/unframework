import OnceSlot from "./OnceSlot";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface OnceActionSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { href?: string; label: string } & OnceActionSlots &
    Omit<PropsOf<"a"> & PropsOf<"button">, "href" | "label" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ href, label, default$, class: className, style, ...attributes }) => {
  const Tag = href ? "a" : "button";

  return (
    <>
      <Tag href={Tag === "a" ? href : undefined} class={className} style={style} {...attributes}>
        <OnceSlot
          label={label}
          text$={(shown) => <span class="once-fill">{default$?.() ?? shown.label}</span>}
        />
      </Tag>
    </>
  );
});
