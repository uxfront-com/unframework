import { scopeAttributes } from "./_unframework/scopeAttributes";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithoutRef, type Ref, useState } from "react";

interface RestFirstProps {
  name: string;
  start: number;
}

export type RestFirstAttributes = Omit<
  ComponentPropsWithoutRef<"input">,
  "name" | "start" | "children"
> & { ref?: Ref<HTMLLabelElement> };

export default function RestFirst({
  name,
  start,
  className,
  style,
  value: _value,
  onInput,
  onFocus,
  onBlur,
  ref,
  ...attributes
}: RestFirstProps & RestFirstAttributes) {
  const [level, setLevel] = useState(start);
  const levelField = useModelText(level, setLevel, { number: true });

  return (
    <label {...scopeAttributes(attributes)} ref={ref}>
      {name}{" "}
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
