import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type StepRootAttributes = Omit<ComponentPropsWithRef<"input">, "children">;

export default function StepRoot({
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: StepRootAttributes) {
  const [fine] = useState(0.5);
  const [level, setLevel] = useState(2.5);
  const levelField = useModelText(level, setLevel, { number: true });

  return (
    <input
      type="range"
      aria-label="Step after, root"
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
      step={fine}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
