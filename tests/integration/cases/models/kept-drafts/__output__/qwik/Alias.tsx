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

export interface AliasModels {
  value?: string;
  onValueChange$?: QRL<(value: string) => void>;
}

export default component$<
  AliasModels &
    Omit<PropsOf<"input">, "value" | "onValueChange$" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(
  ({
    value: valueProp,
    onValueChange$,
    class: className,
    style,
    onChange$,
    ref,
    ...attributes
  }) => {
    const valueLocal = useSignal<string>("");
    const value = useComputed$(() => (valueProp === undefined ? valueLocal.value : valueProp));

    const setValue = $(async (next: string) => {
      if (valueProp === undefined) valueLocal.value = next;
      await onValueChange$?.(next);
    });

    const currentValue = value.value;
    const valueInput = useSignal<HTMLInputElement>();

    return (
      <input
        type="text"
        ref={(element) => {
          valueInput.value = element;
          if (ref) ref.value = element;
        }}
        value={modelText.shown(valueInput.value, currentValue, { lazy: true })}
        onChange$={[
          ...syncListeners(onChange$),
          $((event, element) => {
            setValue(modelText.read(element, { lazy: true }));
            runListeners(onChange$, event, element);
          }),
        ]}
        class={className}
        style={style}
        {...attributes}
      />
    );
  },
);
