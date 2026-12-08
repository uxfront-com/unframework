import CheckControl from "./CheckControl";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentPropsWithRef, useState } from "react";

export interface CheckModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export type CheckAttributes = Omit<
  ComponentPropsWithRef<typeof CheckControl>,
  "label" | "checked" | "onCheckedChange" | "children"
>;

export default function Check({
  label,
  checked: checkedProp,
  onCheckedChange,
  className,
  style,
  ...attributes
}: { label: string } & CheckModels & CheckAttributes) {
  const [localChecked, setLocalChecked] = useState<{ value: boolean }>({ value: false });
  const checked = checkedProp === undefined ? localChecked.value : checkedProp;

  return (
    <label className={cx("check", className)} style={style} {...scopeAttributes(attributes)}>
      <CheckControl
        checked={checked}
        onCheckedChange={(value_1) => {
          setLocalChecked({ value: value_1 });
          onCheckedChange?.(value_1);
        }}
        {...restAttributes(attributes)}
      />
      <span>{label}</span>
    </label>
  );
}

/** What the consumer passes, but the scope attributes of its styled parents, which the root keeps. */
function restAttributes<T extends object>(props: T): T {
  const rest = { ...props };
  for (const key of Object.keys(rest)) {
    if (key.startsWith("data-uf-")) Reflect.deleteProperty(rest, key);
  }
  return rest;
}
