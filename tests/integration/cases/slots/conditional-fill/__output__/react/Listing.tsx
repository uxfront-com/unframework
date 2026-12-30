import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ListingSlots {
  empty?: ReactNode;
}

export type ListingAttributes = Omit<
  ComponentPropsWithRef<"section">,
  "label" | "empty" | "children"
>;

export default function Listing({
  label,
  empty,
  className,
  style,
  ...attributes
}: { label: string } & ListingSlots & ListingAttributes) {
  return (
    <section className={cx("listing", className)} aria-label={label} style={style} {...attributes}>
      {empty}
    </section>
  );
}
