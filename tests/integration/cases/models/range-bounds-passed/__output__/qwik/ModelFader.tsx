import { modelText } from "./_unframework/modelText";
import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  type Signal,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export interface ModelFaderModels {
  value?: number;
  onValueChange$?: QRL<(value: number) => void>;
}

export default component$<
  ModelFaderModels &
    Omit<PropsOf<"input">, "value" | "onValueChange$" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(({ value: valueProp, onValueChange$, class: className, style, onInput$, ref, ...attributes }) => {
  const valueLocal = useSignal<number>(0);
  const value = useComputed$(() => (valueProp === undefined ? valueLocal.value : valueProp));

  const setValue = $(async (next: number) => {
    if (valueProp === undefined) valueLocal.value = next;
    await onValueChange$?.(next);
  });

  const currentValue = value.value;
  const valueInput = useSignal<HTMLInputElement>();

  return (
    <input
      type="range"
      ref={(element) => {
        valueInput.value = element;
        if (ref) ref.value = element;
      }}
      onInput$={[
        ...syncListeners(onInput$),
        $((event, element) => {
          setValue(modelText.read(element, { number: true }));
          runListeners(onInput$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
      value={modelText.shown(valueInput.value, currentValue, { number: true })}
    />
  );
});
