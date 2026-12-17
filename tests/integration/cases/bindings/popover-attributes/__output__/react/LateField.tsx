import LateInput from "./LateInput";
import type { ComponentPropsWithRef } from "react";

export type LateFieldAttributes = Omit<
  ComponentPropsWithRef<typeof LateInput>,
  "children" | "hint"
> &
  Partial<Pick<ComponentPropsWithRef<typeof LateInput>, "hint">>;

export default function LateField({ className, style, ...attributes }: LateFieldAttributes) {
  return (
    <LateInput
      hint="Late"
      className={className}
      style={style}
      popoverTarget="tips"
      {...attributes}
    />
  );
}
