import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface BoxEvents {
  onPress$?: QRL<() => void>;
}

export default component$<
  { label: string } & BoxEvents &
    Omit<PropsOf<"input">, "label" | "onPress$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, onPress$, class: className, style, onClick$, ...attributes }) => {
  return (
    <input
      type="checkbox"
      aria-label={label}
      onClick$={[
        ...syncListeners(onClick$),
        $((event, element) => {
          onPress$?.();
          runListeners(onClick$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
