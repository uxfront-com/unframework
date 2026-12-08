import { type ComponentPropsWithRef, useState } from "react";

export interface CheckInputModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export type CheckInputAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "checked" | "onCheckedChange" | "children"
>;

export default function CheckInput({
  checked: checkedProp,
  onCheckedChange,
  className,
  style,
  onChange,
  ...attributes
}: CheckInputModels & CheckInputAttributes) {
  const [localChecked, setLocalChecked] = useState<{ value: boolean }>({ value: false });
  const checked = checkedProp === undefined ? localChecked.value : checkedProp;

  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => {
        setLocalChecked({ value: event.target.checked });
        onCheckedChange?.(event.target.checked);
        onChange?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
