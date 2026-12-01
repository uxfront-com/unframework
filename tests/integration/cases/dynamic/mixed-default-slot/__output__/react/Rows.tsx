import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface RowsSlots {
  children?: ReactNode;
}

export type RowsAttributes = Omit<ComponentPropsWithRef<"ul">, "items" | "children">;

export default function Rows({
  items,
  children,
  className,
  style,
  ...attributes
}: { items: string[] } & RowsSlots & RowsAttributes) {
  return (
    <ul className={cx("rows", className)} aria-label="Rows" style={style} {...attributes}>
      {items.map((item) => (
        <li key={item}>
          {item} {children}
        </li>
      ))}
    </ul>
  );
}
