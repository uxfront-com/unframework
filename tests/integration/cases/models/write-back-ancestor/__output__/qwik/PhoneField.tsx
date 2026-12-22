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

export interface PhoneFieldModels {
  number?: string;
  onNumberChange$?: QRL<(number: string) => void>;
}

export default component$<
  PhoneFieldModels &
    Omit<PropsOf<"input">, "number" | "onNumberChange$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ number: numberProp, onNumberChange$, class: className, style, onInput$, ...attributes }) => {
  const numberLocal = useSignal<string>("");
  const number = useComputed$(() => (numberProp === undefined ? numberLocal.value : numberProp));

  const setNumber = $(async (next: string) => {
    if (numberProp === undefined) numberLocal.value = next;
    await onNumberChange$?.(next);
  });

  const currentNumber = number.value;

  return (
    <input
      type="text"
      aria-label="Phone"
      value={currentNumber}
      onInput$={[
        ...syncListeners(onInput$),
        $((event, element) => {
          setNumber(element.value);
          runListeners(onInput$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
