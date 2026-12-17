import { later } from "./later";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  untrack,
  useComputed$,
} from "@qwik.dev/core";

export default component$<
  { name: string; link?: boolean } & Omit<
    PropsOf<"a"> & PropsOf<"button">,
    "name" | "link" | "class" | "style"
  > & { class?: ClassList; style?: CSSProperties }
>(({ name, link, class: className, style, ...attributes }) => {
  const textLoad = useComputed$(() => untrack(() => later(name)));
  const text = textLoad.value;

  const Tag = link ? "a" : "button";

  return (
    <>
      <Tag class={className} style={style} {...attributes}>
        {text}
      </Tag>
    </>
  );
});
