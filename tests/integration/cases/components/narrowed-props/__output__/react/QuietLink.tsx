import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface QuietLinkSlots {
  children?: ReactNode;
}

export type QuietLinkAttributes = Omit<ComponentPropsWithRef<"a">, "label" | "href" | "children">;

export default function QuietLink({
  label,
  href,
  children,
  className,
  style,
  ...attributes
}: { label: string; href: string } & QuietLinkSlots & QuietLinkAttributes) {
  return (
    <a className={cx("page quiet", className)} href={href} style={style} {...attributes}>
      {label}
      {children}
    </a>
  );
}
