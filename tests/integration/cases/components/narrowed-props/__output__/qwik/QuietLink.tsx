import { type CSSProperties, type ClassList, type PropsOf, Slot, component$ } from "@qwik.dev/core";

export default component$<
  { label: string; href: string } & Omit<PropsOf<"a">, "label" | "href" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, href, class: className, style, ...attributes }) => {
  return (
    <a class={["page quiet", className]} href={href} style={style} {...attributes}>
      {label}
      <Slot />
    </a>
  );
});
