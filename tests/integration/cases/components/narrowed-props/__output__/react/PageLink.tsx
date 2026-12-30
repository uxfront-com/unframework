import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface PageLinkSlots {
  children?: ReactNode;
}

export type PageLinkAttributes = Omit<ComponentPropsWithRef<"a">, "label" | "href" | "children">;

export default function PageLink({
  label,
  href,
  children,
  className,
  style,
  ...attributes
}: { label: string; href: string } & PageLinkSlots & PageLinkAttributes) {
  return (
    <a className={cx("page", className)} href={href} style={style} {...attributes}>
      {label}
      {children}
    </a>
  );
}
