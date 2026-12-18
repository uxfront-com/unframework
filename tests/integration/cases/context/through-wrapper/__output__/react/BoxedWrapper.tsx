import NameProvider from "./NameProvider";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface BoxedWrapperSlots {
  children?: ReactNode;
}

export type BoxedWrapperAttributes = Omit<
  ComponentPropsWithRef<typeof NameProvider>,
  "name" | "children"
>;

export default function BoxedWrapper({
  name,
  children,
  className,
  style,
  ...attributes
}: { name: string } & BoxedWrapperSlots & BoxedWrapperAttributes) {
  return (
    <NameProvider name={name} className={className} style={style} {...attributes}>
      <div data-part="box">{children}</div>
    </NameProvider>
  );
}
