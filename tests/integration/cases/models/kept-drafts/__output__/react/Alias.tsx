import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export interface AliasModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export type AliasAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "value" | "onValueChange" | "children"
>;

export default function Alias({
  value: valueProp,
  onValueChange,
  className,
  style,
  onChange,
  onFocus,
  onBlur,
  ...attributes
}: AliasModels & AliasAttributes) {
  const [localValue, setLocalValue] = useState<{ value: string }>({ value: "" });
  const value = valueProp === undefined ? localValue.value : valueProp;

  const valueField = useModelText(
    value,
    (value_1) => {
      setLocalValue({ value: value_1 });
      onValueChange?.(value_1);
    },
    { lazy: true },
  );

  return (
    <input
      type="text"
      value={valueField.value}
      onChange={(event) => {
        valueField.onChange(event);
        onChange?.(event);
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
