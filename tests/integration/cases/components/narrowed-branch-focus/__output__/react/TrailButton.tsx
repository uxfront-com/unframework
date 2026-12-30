import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export type TrailButtonAttributes = Omit<
  ComponentPropsWithRef<"button">,
  "page" | "active" | "children"
>;

export default function TrailButton({
  page,
  active,
  className,
  style,
  ...attributes
}: { page: number; active: "true" | "false" } & TrailButtonAttributes) {
  return (
    <button
      type="button"
      className={cx("trail-button", className)}
      data-active={active}
      style={style}
      {...attributes}
    >{`Page ${page}`}</button>
  );
}
