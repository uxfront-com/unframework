import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { type ComponentPropsWithRef, useLayoutEffect, useMemo, useRef, useState } from "react";

export interface ChoiceEvents {
  onPick?: (value: string) => void;
}

export type ChoiceAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "value" | "onPick" | "children"
>;

export default function Choice({
  value,
  onPick,
  className,
  style,
  ref,
  ...attributes
}: { value: string } & ChoiceEvents & ChoiceAttributes) {
  const valueRef = useRef(value);
  const onPickRef = useRef(onPick);
  useLayoutEffect(() => {
    valueRef.current = value;
    onPickRef.current = onPick;
  });

  const [sizeListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", () => onPickRef.current?.(valueRef.current)),
  );

  const rootRef = useMemo(() => mergeRefs(sizeListeners, ref), [sizeListeners, ref]);

  return (
    <input
      type="radio"
      name="size"
      value={value}
      aria-label={value}
      ref={rootRef}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
