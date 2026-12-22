import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface SaverEvents {
  onSave$?: QRL<(label: string) => void>;
}

export default component$<
  { label: string } & SaverEvents &
    Omit<PropsOf<"button">, "label" | "onSave$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, onSave$, class: className, style, onClick$, ...attributes }) => {
  return (
    <button
      type="button"
      onClick$={[
        ...syncListeners(onClick$),
        $((event, element) => {
          onSave$?.(label);
          runListeners(onClick$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    >
      {label}
    </button>
  );
});
