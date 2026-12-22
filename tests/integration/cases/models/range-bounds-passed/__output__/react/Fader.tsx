import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

interface FaderProps {
  start: number;
}

export type FaderAttributes = Omit<ComponentPropsWithRef<"input">, "start" | "children">;

export default function Fader({
  start,
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: FaderProps & FaderAttributes) {
  const [level, setLevel] = useState(start);
  const levelField = useModelText(level, setLevel, { number: true });

  return (
    <input
      type="range"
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
      className={className}
      style={style}
      {...attributes}
    />
  );
}
