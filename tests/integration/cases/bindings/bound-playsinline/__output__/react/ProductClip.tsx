import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export interface ProductClipProps {
  inline: boolean;
}

export type ProductClipAttributes = Omit<ComponentPropsWithRef<"figure">, "inline" | "children">;

export default function ProductClip({
  inline,
  className,
  style,
  ...attributes
}: ProductClipProps & ProductClipAttributes) {
  return (
    <figure className={cx("product-clip", className)} style={style} {...attributes}>
      <video playsInline={inline} width={320} height={180} aria-label="Product clip" />
      <figcaption>The desk, assembled in two minutes.</figcaption>
    </figure>
  );
}
