import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface MemoSlots {
  title?: ReactNode;
  children?: ReactNode;
}

export type MemoAttributes = Omit<ComponentPropsWithRef<"section">, "label" | "title" | "children">;

export default function Memo({
  label,
  title,
  children,
  className,
  style,
  ...attributes
}: { label: string } & MemoSlots & MemoAttributes) {
  return (
    <section className={cx("memo", className)} aria-label={label} style={style} {...attributes}>
      {title != null ? <header className="title">{title}</header> : null}
      {children != null ? <div className="body">{children}</div> : <p>Empty memo</p>}
    </section>
  );
}
