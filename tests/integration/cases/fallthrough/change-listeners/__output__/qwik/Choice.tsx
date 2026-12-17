import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface ChoiceEvents {
  onPick$?: QRL<(value: string) => void>;
}

export default component$<
  { value: string } & ChoiceEvents &
    Omit<PropsOf<"input">, "value" | "onPick$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ value, onPick$, class: className, style, onChange$, ...attributes }) => {
  return (
    <input
      type="radio"
      name="size"
      value={value}
      aria-label={value}
      onChange$={[
        ...syncListeners(onChange$),
        $((event, element) => {
          onPick$?.(value);
          runListeners(onChange$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
