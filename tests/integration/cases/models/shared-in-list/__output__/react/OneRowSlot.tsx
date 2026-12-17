import type { ComponentPropsWithRef, ReactNode } from "react";

export interface OneRowSlotSlots {
  children?: ReactNode;
}

export type OneRowSlotAttributes = Omit<ComponentPropsWithRef<"div">, "label" | "children">;

const rows = ["only"];

export default function OneRowSlot({
  label,
  children,
  className,
  style,
  ...attributes
}: { label: string } & OneRowSlotSlots & OneRowSlotAttributes) {
  return (
    <div className={className} style={style} {...attributes}>
      {rows.map((row) => (
        <div key={row} role="group" aria-label={`${label} ${row}`}>
          {children}
        </div>
      ))}
    </div>
  );
}
