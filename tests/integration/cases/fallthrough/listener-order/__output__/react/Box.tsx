import type { ComponentPropsWithRef } from "react";

export interface BoxEvents {
  onPress?: () => void;
}

export type BoxAttributes = Omit<ComponentPropsWithRef<"input">, "label" | "onPress" | "children">;

export default function Box({
  label,
  onPress,
  className,
  style,
  onClick,
  ...attributes
}: { label: string } & BoxEvents & BoxAttributes) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      onClick={(event) => {
        onPress?.();
        onClick?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
