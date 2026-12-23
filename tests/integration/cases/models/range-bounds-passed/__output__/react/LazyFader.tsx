import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { useModelDraft } from "./_unframework/useModelDraft";
import { looseToNumber } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useMemo, useState } from "react";

interface LazyFaderProps {
  start: number;
}

export type LazyFaderAttributes = Omit<ComponentPropsWithRef<"input">, "start" | "children">;

export default function LazyFader({
  start,
  className,
  style,
  value: _value,
  onInput,
  ref,
  ...attributes
}: LazyFaderProps & LazyFaderAttributes) {
  const [level, setLevel] = useState(start);
  const [levelField, setLevelDraft] = useModelDraft(level);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setLevel(looseToNumber((event.currentTarget as HTMLInputElement).value) as typeof level);
        setLevelDraft(null);
      }),
  );

  const rootRef = useMemo(() => mergeRefs(inputListeners, ref), [inputListeners, ref]);

  return (
    <input
      type="range"
      value={levelField.value}
      onInput={(event) => {
        levelField.onInput(event);
        onInput?.(event);
      }}
      ref={rootRef}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
