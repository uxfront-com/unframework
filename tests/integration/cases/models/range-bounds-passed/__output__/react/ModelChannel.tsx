import { scopeAttributes } from "./_unframework/scopeAttributes";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithoutRef, type Ref, useState } from "react";

interface ModelChannelProps {
  name: string;
}

export interface ModelChannelModels {
  value?: number;
  onValueChange?: (value: number) => void;
}

export type ModelChannelAttributes = Omit<
  ComponentPropsWithoutRef<"input">,
  "name" | "value" | "onValueChange" | "children"
> & { ref?: Ref<HTMLLabelElement> };

export default function ModelChannel({
  name,
  value: valueProp,
  onValueChange,
  className,
  style,
  onInput,
  onFocus,
  onBlur,
  ref,
  ...attributes
}: ModelChannelProps & ModelChannelModels & ModelChannelAttributes) {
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
    <label {...scopeAttributes(attributes)} ref={ref}>
      {name}{" "}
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
        {...restAttributes(attributes)}
      />
    </label>
  );
}

/** What the consumer passes, but the scope attributes of its styled parents, which the root keeps. */
function restAttributes<T extends object>(props: T): T {
  const rest = { ...props };
  for (const key of Object.keys(rest)) {
    if (key.startsWith("data-uf-")) Reflect.deleteProperty(rest, key);
  }
  return rest;
}
