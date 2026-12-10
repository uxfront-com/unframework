import Memo from "./Memo";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface CaptionedSlots {
  caption?: ReactNode;
}

export type CaptionedAttributes = Omit<
  ComponentPropsWithRef<typeof Memo>,
  "label" | "caption" | "children"
>;

export default function Captioned({
  label,
  caption,
  className,
  style,
  ...attributes
}: { label: string } & CaptionedSlots & CaptionedAttributes) {
  return (
    <Memo label={label} className={className} style={style} {...attributes}>
      <>{caption}</>
    </Memo>
  );
}
