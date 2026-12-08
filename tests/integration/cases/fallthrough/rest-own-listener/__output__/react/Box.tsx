import { cx } from "./_unframework/cx";
import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentPropsWithRef, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface BoxEvents {
  onToggled?: () => void;
}

export type BoxAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "label" | "onToggled" | "children"
>;

export default function Box({
  label,
  onToggled,
  className,
  style,
  ref,
  ...attributes
}: { label: string } & BoxEvents & BoxAttributes) {
  const onToggledRef = useRef(onToggled);
  useLayoutEffect(() => {
    onToggledRef.current = onToggled;
  });

  const [inputListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => onToggledRef.current?.()),
  );

  const rootRef = useMemo(() => mergeRefs(inputListeners, ref), [inputListeners, ref]);

  return (
    <input
      type="checkbox"
      className={cx("box", className)}
      aria-label={label}
      title="Box's own"
      ref={rootRef}
      style={style}
      {...scopeAttributes(attributes)}
      {...restAttributes(attributes)}
    />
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
