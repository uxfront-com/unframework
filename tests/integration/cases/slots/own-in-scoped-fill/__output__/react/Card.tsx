import Caption from "./Caption";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface CardSlots {
  children?: ReactNode;
  hint?: ReactNode;
}

export type CardAttributes = Omit<
  ComponentPropsWithRef<typeof Caption>,
  "label" | "children" | "hint" | "text" | "renderDefault" | "renderHint"
>;

export default function Card({
  label,
  children,
  hint,
  className,
  style,
  ...attributes
}: { label: string } & CardSlots & CardAttributes) {
  return (
    <Caption
      text={label}
      className={className}
      style={style}
      {...attributes}
      renderDefault={({ text }) => <b>{children ?? text}</b>}
      renderHint={({ text }) => <i>{hint ?? text.toLowerCase()}</i>}
    />
  );
}
