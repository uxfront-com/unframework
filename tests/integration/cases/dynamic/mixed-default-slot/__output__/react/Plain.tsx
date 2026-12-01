import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface PlainSlots {
  children?: ReactNode;
}

export type PlainAttributes = Omit<ComponentPropsWithRef<"p">, "items" | "children">;

export default function Plain({
  items,
  children,
  className,
  style,
  ...attributes
}: { items: string[] } & PlainSlots & PlainAttributes) {
  return (
    <p className={cx("plain", className)} style={style} {...attributes}>
      {items.join(", ")} {children}
    </p>
  );
}
