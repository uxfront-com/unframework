import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface PanelSlots {
  title?: ReactNode;
  children?: ReactNode;
}

export type PanelAttributes = Omit<ComponentPropsWithRef<"div">, "title" | "children">;

export default function Panel({
  title,
  children,
  className,
  style,
  ...attributes
}: PanelSlots & PanelAttributes) {
  return (
    <div className={cx("panel", className)} style={style} {...attributes}>
      <h4>{title ?? "Untitled"}</h4>
      {children != null ? <div className="body">{children}</div> : null}
    </div>
  );
}
