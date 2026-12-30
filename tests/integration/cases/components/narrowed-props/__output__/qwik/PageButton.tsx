import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  Slot,
  component$,
} from "@qwik.dev/core";

export interface PageButtonEvents {
  onPick$?: QRL<() => void>;
}

export default component$<
  { label: string } & PageButtonEvents &
    Omit<PropsOf<"button">, "label" | "onPick$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, onPick$, class: className, style, onClick$, ...attributes }) => {
  return (
    <button
      type="button"
      class={["page", className]}
      onClick$={[
        ...syncListeners(onClick$),
        $((event, element) => {
          onPick$?.();
          runListeners(onClick$, event, element);
        }),
      ]}
      style={style}
      {...attributes}
    >
      {label}
      <Slot />
    </button>
  );
});
