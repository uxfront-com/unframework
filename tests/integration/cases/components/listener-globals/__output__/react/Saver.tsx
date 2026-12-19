import type { ComponentPropsWithRef } from "react";

export interface SaverEvents {
  onSave?: (label: string) => void;
}

export type SaverAttributes = Omit<
  ComponentPropsWithRef<"button">,
  "label" | "onSave" | "children"
>;

export default function Saver({
  label,
  onSave,
  className,
  style,
  onClick,
  ...attributes
}: { label: string } & SaverEvents & SaverAttributes) {
  return (
    <button
      type="button"
      onClick={(event) => {
        onSave?.(label);
        onClick?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    >
      {label}
    </button>
  );
}
