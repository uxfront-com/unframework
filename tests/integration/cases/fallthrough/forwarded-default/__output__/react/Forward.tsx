import Leaf from "./Leaf";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ForwardSlots {
  children?: ReactNode;
}

export type ForwardAttributes = Omit<ComponentPropsWithRef<typeof Leaf>, "children">;

export default function Forward({
  children,
  className,
  style,
  ...attributes
}: ForwardSlots & ForwardAttributes) {
  return (
    <Leaf className={cx("from-forward", className)} style={style} {...attributes}>
      {children}
    </Leaf>
  );
}
