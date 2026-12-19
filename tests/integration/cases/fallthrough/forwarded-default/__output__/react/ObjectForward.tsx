import Leaf from "./Leaf";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ObjectForwardSlots {
  children?: ReactNode;
}

export type ObjectForwardAttributes = Omit<ComponentPropsWithRef<typeof Leaf>, "children">;

export default function ObjectForward({
  children,
  className,
  style,
  ...attributes
}: ObjectForwardSlots & ObjectForwardAttributes) {
  return (
    <Leaf className={cx("from-forward", className)} style={style} {...attributes}>
      {children}
    </Leaf>
  );
}
