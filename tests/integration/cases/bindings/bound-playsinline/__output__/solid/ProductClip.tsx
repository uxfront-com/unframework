import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface ProductClipProps {
  inline: boolean;
}

export default function ProductClip(
  props: ProductClipProps &
    Omit<ComponentProps<"figure">, "inline" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["inline", "class"]);

  return (
    <figure class={props.class ? `product-clip ${props.class}` : "product-clip"} {...others}>
      <video playsinline={props.inline} width="320" height="180" aria-label="Product clip" />
      <figcaption>The desk, assembled in two minutes.</figcaption>
    </figure>
  );
}
