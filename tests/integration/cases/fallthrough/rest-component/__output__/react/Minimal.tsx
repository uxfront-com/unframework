import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentPropsWithRef } from "react";

export type MinimalAttributes = Omit<
  ComponentPropsWithRef<typeof ControlBase>,
  "size" | "children"
>;

export default function Minimal({
  size,
  className,
  style,
  ...attributes
}: { size: "sm" | "lg" } & MinimalAttributes) {
  return (
    <ShellBase
      className={cx(`minimal minimal-${size}`, className)}
      style={style}
      {...scopeAttributes(attributes)}
    >
      <ControlBase {...restAttributes(attributes)} />
    </ShellBase>
  );
}

/** What the consumer passes, but the scope attributes of its styled parents, which the root keeps. */
function restAttributes<T extends object>(props: T): T {
  const rest = { ...props };
  for (const key of Object.keys(rest)) {
    if (key.startsWith("data-uf-")) Reflect.deleteProperty(rest, key);
  }
  return rest;
}
