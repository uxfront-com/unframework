import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentPropsWithRef } from "react";

export type ToggleAttributes = Omit<
  ComponentPropsWithRef<typeof ControlBase>,
  "size" | "label" | "children"
>;

export default function Toggle({
  size,
  label,
  className,
  style,
  ...attributes
}: { size: "sm" | "lg"; label: string } & ToggleAttributes) {
  return (
    <ShellBase
      className={cx(`toggle toggle-${size}`, className)}
      style={style}
      {...scopeAttributes(attributes)}
    >
      <ControlBase className="toggle-field" {...restAttributes(attributes)} />
      <span>{label}</span>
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
