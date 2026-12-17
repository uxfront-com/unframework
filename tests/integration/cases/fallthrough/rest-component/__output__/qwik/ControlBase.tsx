import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export interface ControlBaseModels {
  checked?: boolean;
  onCheckedChange$?: QRL<(checked: boolean) => void>;
}

export default component$<
  ControlBaseModels &
    Omit<PropsOf<"input">, "checked" | "onCheckedChange$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(
  ({
    checked: checkedProp,
    onCheckedChange$,
    class: className,
    style,
    onChange$,
    onKeyDown$,
    ...attributes
  }) => {
    const checkedLocal = useSignal<boolean>(false);
    const checked = useComputed$(() =>
      checkedProp === undefined ? checkedLocal.value : checkedProp,
    );

    const setChecked = $(async (next: boolean) => {
      if (checkedProp === undefined) checkedLocal.value = next;
      await onCheckedChange$?.(next);
    });

    const currentChecked = checked.value;

    return (
      <input
        type="checkbox"
        role="switch"
        checked={currentChecked}
        onChange$={[
          ...syncListeners(onChange$),
          $((event, element) => {
            setChecked(element.checked);
            runListeners(onChange$, event, element);
          }),
        ]}
        onKeyDown$={[
          ...syncListeners(onKeyDown$),
          $((event, element) => {
            {
              async function toggleOnEnter(event: KeyboardEvent) {
                if (event.key === "Enter") await setChecked(!checked.value);
              }

              void toggleOnEnter(event);
            }
            runListeners(onKeyDown$, event, element);
          }),
        ]}
        class={className}
        style={style}
        {...attributes}
      />
    );
  },
);
