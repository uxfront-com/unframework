import { cx } from "./_unframework/cx";
import type { Tone } from "./tone";
import { type ComponentPropsWithRef, useLayoutEffect, useRef, useState } from "react";

export interface BaseEvents {
  onClick?: (count: number) => void;
}

export interface BaseModels {
  value?: string;
  onValueChange?: (value: string) => void;
}

export type BaseAttributes = Omit<
  ComponentPropsWithRef<"button">,
  "text" | "tone" | "onClick" | "value" | "onValueChange" | "children"
>;

export default function Base({
  text,
  tone = "plain",
  onClick,
  value: valueProp,
  onValueChange,
  className,
  style,
  ...attributes
}: { text: string; tone?: Tone } & BaseEvents & BaseModels & BaseAttributes) {
  const [localValue, setLocalValue] = useState<{ value: string }>({ value: "idle" });
  const value = valueProp === undefined ? localValue.value : valueProp;
  const valueRef = useRef(value);

  useLayoutEffect(() => {
    valueRef.current = value;
  });

  function press() {
    valueRef.current = "pressed";
    setLocalValue({ value: valueRef.current });
    onValueChange?.(valueRef.current);
    onClick?.(42);
  }

  return (
    <button
      type="button"
      className={cx("base own", className)}
      data-tone={tone}
      onClick={press}
      style={style}
      {...attributes}
    >
      {text}: {value}
    </button>
  );
}
