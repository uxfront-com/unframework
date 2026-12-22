import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type MinRootAttributes = Omit<ComponentPropsWithRef<"input">, "children">;

export default function MinRoot({
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: MinRootAttributes) {
  const [low] = useState(-50);
  const [level, setLevel] = useState(-20);
  const levelField = useModelText(level, setLevel, { number: true });

  return (
    <input
      type="range"
      aria-label="Min after, root"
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
      min={low}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
