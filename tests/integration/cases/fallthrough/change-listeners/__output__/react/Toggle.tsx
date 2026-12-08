import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export type ToggleAttributes = Omit<ComponentPropsWithRef<"input">, "label" | "children">;

export default function Toggle({
  label,
  className,
  style,
  ...attributes
}: { label: string } & ToggleAttributes) {
  return (
    <input
      type="checkbox"
      className={cx("toggle", className)}
      aria-label={label}
      style={style}
      {...attributes}
    />
  );
}
