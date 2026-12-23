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
  onToggled$?: QRL<() => void>;
}

export default component$<
  { label: string } & BoxEvents &
    Omit<PropsOf<"input">, "label" | "onToggled$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, onToggled$, class: className, style, onChange$, ...attributes }) => {
  return (
    <input
      type="checkbox"
      class={["box", className]}
      aria-label={label}
      title="Box's own"
      onChange$={[
        ...syncListeners(onChange$),
        $((event, element) => {
          onToggled$?.();
          runListeners(onChange$, event, element);
        }),
      ]}
      style={style}
      {...attributes}
    />
  );
});
