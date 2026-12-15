import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentPropsWithRef } from "react";

export type PanelAttributes = Omit<ComponentPropsWithRef<"div">, "label" | "children">;

export default function Panel({
  label,
  className,
  style,
  ref,
  ...attributes
}: { label: string } & PanelAttributes) {
  return (
    <div
      popover="auto"
      className={className}
      style={style}
      {...scopeAttributes(attributes)}
      ref={ref}
      {...restAttributes(attributes)}
    >
      {label}
    </div>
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
