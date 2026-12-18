import NameProvider from "./NameProvider";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ForwardingWrapperSlots {
  children?: ReactNode;
}

export type ForwardingWrapperAttributes = Omit<
  ComponentPropsWithRef<"section">,
  "name" | "children"
>;

export default function ForwardingWrapper({
  name,
  children,
  className,
  style,
  ...attributes
}: { name: string } & ForwardingWrapperSlots & ForwardingWrapperAttributes) {
  return (
    <section data-part="forwarding" className={className} style={style} {...attributes}>
      <NameProvider name={name}>{children}</NameProvider>
    </section>
  );
}
