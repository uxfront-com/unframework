import CheckControl from "./CheckControl";
import { cx } from "./_unframework/cx";
import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentPropsWithRef, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface CheckEvents {
  onToggled?: () => void;
}

export interface CheckModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export type CheckAttributes = Omit<
  ComponentPropsWithRef<typeof CheckControl>,
  "label" | "onToggled" | "checked" | "onCheckedChange" | "children"
>;

export default function Check({
  label,
  onToggled,
  checked: checkedProp,
  onCheckedChange,
  className,
  style,
  ref,
  ...attributes
}: { label: string } & CheckEvents & CheckModels & CheckAttributes) {
  const onToggledRef = useRef(onToggled);
  useLayoutEffect(() => {
    onToggledRef.current = onToggled;
  });

  const [localChecked, setLocalChecked] = useState<{ value: boolean }>({ value: false });
  const checked = checkedProp === undefined ? localChecked.value : checkedProp;

  const [checkControlListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => onToggledRef.current?.()),
  );

  const rootRef = useMemo(
    () => mergeRefs(checkControlListeners, ref),
    [checkControlListeners, ref],
  );

  return (
    <label className={cx("check", className)} style={style} {...scopeAttributes(attributes)}>
      <CheckControl
        checked={checked}
        onCheckedChange={(value_1) => {
          setLocalChecked({ value: value_1 });
          onCheckedChange?.(value_1);
        }}
        title="Check's own"
        ref={rootRef}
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
