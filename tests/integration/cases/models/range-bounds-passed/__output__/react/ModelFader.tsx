import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export interface ModelFaderModels {
  value?: number;
  onValueChange?: (value: number) => void;
}

export type ModelFaderAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "value" | "onValueChange" | "children"
>;

export default function ModelFader({
  value: valueProp,
  onValueChange,
  className,
  style,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: ModelFaderModels & ModelFaderAttributes) {
  const [localValue, setLocalValue] = useState<{ value: number }>({ value: 0 });
  const value = valueProp === undefined ? localValue.value : valueProp;

  const valueField = useModelText(
    value,
    (value_1) => {
      setLocalValue({ value: value_1 });
      onValueChange?.(value_1);
    },
    { number: true },
  );

  return (
    <input
      type="range"
      value={valueField.value}
      onInput={(event) => {
        valueField.onInput(event);
        onInput?.(event);
      }}
      onFocus={(event) => {
        valueField.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        valueField.onBlur();
        onBlur?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
