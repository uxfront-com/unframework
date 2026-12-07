import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ShellBaseSlots {
  children?: ReactNode;
}

export type ShellBaseAttributes = Omit<ComponentPropsWithRef<"label">, "children">;

export default function ShellBase({
  children,
  className,
  style,
  ...attributes
}: ShellBaseSlots & ShellBaseAttributes) {
  return (
    <label className={cx("shell", className)} style={style} {...attributes}>
      {children}
    </label>
  );
}
