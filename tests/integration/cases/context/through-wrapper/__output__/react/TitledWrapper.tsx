import NameProvider from "./NameProvider";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface TitledWrapperSlots {
  title?: ReactNode;
}

export type TitledWrapperAttributes = Omit<
  ComponentPropsWithRef<typeof NameProvider>,
  "name" | "title" | "children"
>;

export default function TitledWrapper({
  name,
  title,
  className,
  style,
  ...attributes
}: { name: string } & TitledWrapperSlots & TitledWrapperAttributes) {
  return (
    <NameProvider name={name} className={className} style={style} {...attributes} title={title} />
  );
}
