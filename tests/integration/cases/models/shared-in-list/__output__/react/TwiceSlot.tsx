import type { ComponentPropsWithRef, ReactNode } from "react";

export interface TwiceSlotSlots {
  children?: ReactNode;
}

export type TwiceSlotAttributes = Omit<ComponentPropsWithRef<"div">, "label" | "children">;

export default function TwiceSlot({
  label,
  children,
  className,
  style,
  ...attributes
}: { label: string } & TwiceSlotSlots & TwiceSlotAttributes) {
  return (
    <div className={className} style={style} {...attributes}>
      <div role="group" aria-label={`${label} first`}>
        {children}
      </div>
      <div role="group" aria-label={`${label} second`}>
        {children}
      </div>
    </div>
  );
}
