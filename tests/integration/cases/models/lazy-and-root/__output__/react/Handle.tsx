import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export interface HandleModels {
  handle?: string;
  onHandleChange?: (value: string) => void;
}

export type HandleAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "handle" | "onHandleChange" | "children"
>;

export default function Handle({
  handle: handleProp,
  onHandleChange,
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: HandleModels & HandleAttributes) {
  const [localHandle, setLocalHandle] = useState<{ value: string }>({ value: "" });
  const handle = handleProp === undefined ? localHandle.value : handleProp;

  const handleField = useModelText(
    handle,
    (value_1) => {
      setLocalHandle({ value: value_1 });
      onHandleChange?.(value_1);
    },
    { trim: true },
  );

  return (
    <input
      type="text"
      aria-label="Handle"
      value={handleField.value}
      onInput={(event) => {
        handleField.onChange(event);
        onInput?.(event);
      }}
      onFocus={(event) => {
        handleField.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        handleField.onBlur();
        onBlur?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
