import Memo from "./Memo";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface RelaySlots {
  children?: ReactNode;
}

export type RelayAttributes = Omit<ComponentPropsWithRef<typeof Memo>, "label" | "children">;

export default function Relay({
  label,
  children,
  className,
  style,
  ...attributes
}: { label: string } & RelaySlots & RelayAttributes) {
  return (
    <Memo label={label} className={className} style={style} {...attributes}>
      {children}
    </Memo>
  );
}
