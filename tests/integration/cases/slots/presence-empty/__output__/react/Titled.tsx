import Memo from "./Memo";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface TitledSlots {
  children?: ReactNode;
}

export type TitledAttributes = Omit<
  ComponentPropsWithRef<typeof Memo>,
  "label" | "children" | "title"
>;

export default function Titled({
  label,
  children,
  className,
  style,
  ...attributes
}: { label: string } & TitledSlots & TitledAttributes) {
  return (
    <Memo label={label} className={className} style={style} {...attributes} title={children} />
  );
}
