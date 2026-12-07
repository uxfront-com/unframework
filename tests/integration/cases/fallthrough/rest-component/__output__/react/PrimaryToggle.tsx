import Toggle from "./Toggle";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export type PrimaryToggleAttributes = Omit<
  ComponentPropsWithRef<typeof Toggle>,
  "label" | "children" | "size"
> &
  Partial<Pick<ComponentPropsWithRef<typeof Toggle>, "size">>;

export default function PrimaryToggle({
  label,
  className,
  style,
  ...attributes
}: { label: string } & PrimaryToggleAttributes) {
  return (
    <Toggle
      size="lg"
      label={label}
      className={cx("primary", className)}
      style={style}
      {...attributes}
    />
  );
}
