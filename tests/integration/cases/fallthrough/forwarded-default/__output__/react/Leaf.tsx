import type { ComponentPropsWithRef, ReactNode } from "react";

export interface LeafSlots {
  children?: ReactNode;
}

export type LeafAttributes = Omit<ComponentPropsWithRef<"button">, "children">;

export default function Leaf({
  children,
  className,
  style,
  ...attributes
}: LeafSlots & LeafAttributes) {
  return (
    <button type="button" data-part="leaf" className={className} style={style} {...attributes}>
      {children ?? "Empty"}
    </button>
  );
}
