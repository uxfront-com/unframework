import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { useModelDraft } from "./_unframework/useModelDraft";
import { type ComponentPropsWithRef, useLayoutEffect, useMemo, useRef, useState } from "react";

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
  onInput,
  ref,
  ...attributes
}: AliasModels & AliasAttributes) {
  const onValueChangeRef = useRef(onValueChange);
  useLayoutEffect(() => {
    onValueChangeRef.current = onValueChange;
  });

  const [localValue, setLocalValue] = useState<{ value: string }>({ value: "" });
  const value = valueProp === undefined ? localValue.value : valueProp;

  const [valueField, setValueDraft] = useModelDraft(value);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setLocalValue({ value: (event.currentTarget as HTMLInputElement).value });
        onValueChangeRef.current?.((event.currentTarget as HTMLInputElement).value);
        setValueDraft(null);
      }),
  );

  const rootRef = useMemo(() => mergeRefs(inputListeners, ref), [inputListeners, ref]);

  return (
    <input
      type="text"
      value={valueField.value}
      onInput={(event) => {
        valueField.onInput(event);
        onInput?.(event);
      }}
      ref={rootRef}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
