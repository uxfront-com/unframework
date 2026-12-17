import { type ComponentPropsWithRef, useState } from "react";

export interface PhoneFieldModels {
  number?: string;
  onNumberChange?: (value: string) => void;
}

export type PhoneFieldAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "number" | "onNumberChange" | "children"
>;

export default function PhoneField({
  number: numberProp,
  onNumberChange,
  className,
  style,
  value: _value,
  onInput,
  ...attributes
}: PhoneFieldModels & PhoneFieldAttributes) {
  const [localNumber, setLocalNumber] = useState<{ value: string }>({ value: "" });
  const number = numberProp === undefined ? localNumber.value : numberProp;

  return (
    <input
      type="text"
      aria-label="Phone"
      value={number}
      onInput={(event) => {
        setLocalNumber({ value: event.currentTarget.value });
        onNumberChange?.(event.currentTarget.value);
        onInput?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
