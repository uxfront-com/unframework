import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type MaxRootAttributes = Omit<ComponentPropsWithRef<"input">, "children">;

export default function MaxRoot({
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: MaxRootAttributes) {
  const [top] = useState(200);
  const [level, setLevel] = useState(150);
  const levelField = useModelText(level, setLevel, { number: true });

  return (
    <input
      type="range"
      aria-label="Max after, root"
      value={levelField.value}
      onInput={(event) => {
        levelField.onInput(event);
        onInput?.(event);
      }}
      onFocus={(event) => {
        levelField.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        levelField.onBlur();
        onBlur?.(event);
      }}
      max={top}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
