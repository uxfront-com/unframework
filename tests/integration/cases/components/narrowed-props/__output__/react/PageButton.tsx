import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface PageButtonEvents {
  onPick?: () => void;
}

export interface PageButtonSlots {
  children?: ReactNode;
}

export type PageButtonAttributes = Omit<
  ComponentPropsWithRef<"button">,
  "label" | "onPick" | "children"
>;

export default function PageButton({
  label,
  onPick,
  children,
  className,
  style,
  onClick,
  ...attributes
}: { label: string } & PageButtonEvents & PageButtonSlots & PageButtonAttributes) {
  return (
    <button
      type="button"
      className={cx("page", className)}
      onClick={(event) => {
        onPick?.();
        onClick?.(event);
      }}
      style={style}
      {...attributes}
    >
      {label}
      {children}
    </button>
  );
}
