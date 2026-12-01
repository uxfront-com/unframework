import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface CaptionSlots {
  renderDefault?: (props: { text: string }) => ReactNode;
  renderHint?: (props: { text: string }) => ReactNode;
}

export type CaptionAttributes = Omit<
  ComponentPropsWithRef<"p">,
  "text" | "renderDefault" | "renderHint" | "children"
>;

export default function Caption({
  text,
  renderDefault,
  renderHint,
  className,
  style,
  ...attributes
}: { text: string } & CaptionSlots & CaptionAttributes) {
  return (
    <p className={cx("caption", className)} style={style} {...attributes}>
      <span className="caption-text">{renderDefault?.({ text })}</span>{" "}
      <small>{renderHint?.({ text })}</small>
    </p>
  );
}
