import { listen } from "./_unframework/listen";
import { mergeRefs } from "./_unframework/mergeRefs";
import { useModelDraft } from "./_unframework/useModelDraft";
import { looseToNumber } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useMemo, useState } from "react";

export type LazyRootAttributes = Omit<ComponentPropsWithRef<"input">, "children">;

export default function LazyRoot({
  className,
  style,
  value: _value,
  onInput,
  ref,
  ...attributes
}: LazyRootAttributes) {
  const [top] = useState(200);
  const [level, setLevel] = useState(150);
  const [levelField, setLevelDraft] = useModelDraft(level);

  const [lazyAfterRootListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setLevel(looseToNumber((event.currentTarget as HTMLInputElement).value) as typeof level);
        setLevelDraft(null);
      }),
  );

  const rootRef = useMemo(
    () => mergeRefs(lazyAfterRootListeners, ref),
    [lazyAfterRootListeners, ref],
  );

  return (
    <input
      type="range"
      aria-label="Lazy after, root"
      value={levelField.value}
      onInput={(event) => {
        levelField.onInput(event);
        onInput?.(event);
      }}
      ref={rootRef}
      max={top}
      className={className}
      style={style}
      {...attributes}
    />
  );
}
