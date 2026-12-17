import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export interface OffsetModels {
  offset?: number | string;
  onOffsetChange?: (value: number | string) => void;
}

export type OffsetAttributes = Omit<
  ComponentPropsWithRef<"input">,
  "offset" | "onOffsetChange" | "children"
>;

export default function Offset({
  offset: offsetProp,
  onOffsetChange,
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ...attributes
}: OffsetModels & OffsetAttributes) {
  const [localOffset, setLocalOffset] = useState<{ value: number | string }>({ value: 0 });
  const offset = offsetProp === undefined ? localOffset.value : offsetProp;

  const offsetField = useModelText(
    offset,
    (value_1) => {
      setLocalOffset({ value: value_1 });
      onOffsetChange?.(value_1);
    },
    { number: true },
  );

  return (
    <input
      type="number"
      aria-label="Offset"
      value={offsetField.value}
      onInput={(event) => {
        offsetField.onChange(event);
        onInput?.(event);
      }}
      onFocus={(event) => {
        offsetField.onFocus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        offsetField.onBlur();
        onBlur?.(event);
      }}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
