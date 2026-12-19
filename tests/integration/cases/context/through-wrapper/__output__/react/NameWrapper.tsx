import NameProvider from "./NameProvider";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface NameWrapperSlots {
  children?: ReactNode;
}

export type NameWrapperAttributes = Omit<
  ComponentPropsWithRef<typeof NameProvider>,
  "name" | "children"
>;

export default function NameWrapper({
  name,
  children,
  className,
  style,
  ...attributes
}: { name: string } & NameWrapperSlots & NameWrapperAttributes) {
  return (
    <NameProvider name={name} className={className} style={style} {...attributes}>
      {children}
    </NameProvider>
  );
}
