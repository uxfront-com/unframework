import NameWrapper from "./NameWrapper";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface OuterWrapperSlots {
  children?: ReactNode;
}

export type OuterWrapperAttributes = Omit<
  ComponentPropsWithRef<typeof NameWrapper>,
  "name" | "children"
>;

export default function OuterWrapper({
  name,
  children,
  className,
  style,
  ...attributes
}: { name: string } & OuterWrapperSlots & OuterWrapperAttributes) {
  return (
    <NameWrapper name={name} className={className} style={style} {...attributes}>
      <div data-part="outer">{children}</div>
    </NameWrapper>
  );
}
