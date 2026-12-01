import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export interface ProductClipProps {
  inline: boolean;
}

export default component$<
  ProductClipProps &
    Omit<PropsOf<"figure">, "inline" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ inline, class: className, style, ...attributes }) => {
  return (
    <figure class={["product-clip", className]} style={style} {...attributes}>
      <video playsInline={inline} width={320} height={180} aria-label="Product clip" />
      <figcaption>The desk, assembled in two minutes.</figcaption>
    </figure>
  );
});
