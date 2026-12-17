import type { ComponentPropsWithRef, ReactNode } from "react";

export interface FrameEvents {
  onEdited?: () => void;
}

export interface FrameSlots {
  children?: ReactNode;
}

export type FrameAttributes = Omit<ComponentPropsWithRef<"div">, "onEdited" | "children">;

export default function Frame({
  onEdited,
  children,
  className,
  style,
  onInput,
  ...attributes
}: FrameEvents & FrameSlots & FrameAttributes) {
  return (
    <div
      onInput={(event) => {
        onEdited?.();
        onInput?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    >
      {children}
    </div>
  );
}
