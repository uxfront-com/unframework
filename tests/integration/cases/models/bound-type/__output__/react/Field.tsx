import { type ComponentPropsWithRef, useState } from "react";

export type FieldType = "text" | "email" | "password" | "search" | "tel" | "url";

export interface FieldModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export type FieldAttributes = Omit<
  ComponentPropsWithRef<"label">,
  "label" | "type" | "value" | "onValueChange" | "children"
>;

export default function Field({
  label,
  type,
  value: valueProp,
  onValueChange,
  className,
  style,
  ...attributes
}: { label: string; type: FieldType } & FieldModels & FieldAttributes) {
  const [localValue, setLocalValue] = useState<{ value: string }>({ value: "" });
  const value = valueProp === undefined ? localValue.value : valueProp;

  return (
    <label className={className} style={style} {...attributes}>
      {label}{" "}
      <input
        type={type}
        value={value}
        onInput={(event) => {
          setLocalValue({ value: event.currentTarget.value });
          onValueChange?.(event.currentTarget.value);
        }}
      />
    </label>
  );
}
