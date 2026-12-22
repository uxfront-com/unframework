import { type ComponentPropsWithRef, type ReactNode, useRef, useState } from "react";

export interface MovedSlotSlots {
  children?: ReactNode;
}

export type MovedSlotAttributes = Omit<ComponentPropsWithRef<"div">, "label" | "children">;

export default function MovedSlot({
  label,
  children,
  className,
  style,
  ...attributes
}: { label: string } & MovedSlotSlots & MovedSlotAttributes) {
  const [moved, setMoved] = useState(false);
  const movedRef = useRef(moved);

  return (
    <div className={className} style={style} {...attributes}>
      {!moved ? (
        <div role="group" aria-label={`${label} top`}>
          {children}
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => {
          movedRef.current = !movedRef.current;
          setMoved(movedRef.current);
        }}
      >
        Move {label}
      </button>
      {moved ? (
        <div role="group" aria-label={`${label} bottom`}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
