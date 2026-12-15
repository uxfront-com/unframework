import type { ComponentPropsWithRef } from "react";

export type OpenerAttributes = Omit<ComponentPropsWithRef<"button">, "label" | "children">;

export default function Opener({
  label,
  className,
  style,
  ...attributes
}: { label: string } & OpenerAttributes) {
  return (
    <button type="button" className={className} style={style} {...attributes}>
      {label}
    </button>
  );
}
