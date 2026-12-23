import { modelText } from "./_unframework/modelText";
import { runListeners, syncListeners } from "./_unframework/runListeners";
import { scopeAttributes } from "./_unframework/scopeAttributes";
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

interface ModelChannelProps {
  name: string;
}

export interface ModelChannelModels {
  value?: number;
  onValueChange$?: QRL<(value: number) => void>;
}

export default component$<
  ModelChannelProps &
    ModelChannelModels &
    Omit<PropsOf<"input">, "name" | "value" | "onValueChange$" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(
  ({
    name,
    value: valueProp,
    onValueChange$,
    class: className,
    style,
    onInput$,
    ref,
    ...attributes
  }) => {
    const valueLocal = useSignal<number>(0);
    const value = useComputed$(() => (valueProp === undefined ? valueLocal.value : valueProp));

    const setValue = $(async (next: number) => {
      if (valueProp === undefined) valueLocal.value = next;
      await onValueChange$?.(next);
    });

    const currentValue = value.value;
    const valueInput = useSignal<HTMLInputElement>();

    return (
      <label {...scopeAttributes(attributes)} ref={ref}>
        {name}{" "}
        <input
          type="range"
          ref={valueInput}
          onInput$={[
            ...syncListeners(onInput$),
            $((event, element) => {
              setValue(modelText.read(element, { number: true }));
              runListeners(onInput$, event, element);
            }),
          ]}
          class={className}
          style={style}
          {...restAttributes(attributes)}
          value={modelText.shown(valueInput.value, currentValue, { number: true })}
        />
      </label>
    );
  },
);

/** What the consumer passes, but the scope attributes its root keeps. */
function restAttributes(attributes: PropsOf<"input">): PropsOf<"input"> {
  return Object.fromEntries(
    Object.entries(attributes).filter(([key]) => !key.startsWith("data-uf-")),
  );
}
