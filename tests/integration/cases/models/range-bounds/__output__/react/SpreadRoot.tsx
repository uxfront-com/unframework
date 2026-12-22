import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type SpreadRootAttributes = Omit<ComponentPropsWithRef<"input">, "children">;

export default function SpreadRoot({
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: SpreadRootAttributes) {
  const [bounds] = useState<{ max: number }>({ max: 200 });
  const [level, setLevel] = useState(150);
  const levelField = useModelText(level, setLevel, { number: true });

  return (
    <input
      type="range"
      aria-label="Spread after, root"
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
      max={bounds.max}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
