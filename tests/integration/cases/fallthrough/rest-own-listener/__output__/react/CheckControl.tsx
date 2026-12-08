import { type ComponentPropsWithRef, useState } from "react";

export interface CheckControlModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export type CheckControlAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "checked" | "onCheckedChange" | "children"
>;

export default function CheckControl({
  checked: checkedProp,
  onCheckedChange,
  className,
  style,
  onChange,
  ...attributes
}: CheckControlModels & CheckControlAttributes) {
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
