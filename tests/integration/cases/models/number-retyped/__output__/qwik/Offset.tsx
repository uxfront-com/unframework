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

export interface OffsetModels {
  offset?: number | string;
  onOffsetChange$?: QRL<(offset: number | string) => void>;
}

export default component$<
  OffsetModels &
    Omit<PropsOf<"input">, "offset" | "onOffsetChange$" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(
  ({
    offset: offsetProp,
    onOffsetChange$,
    class: className,
    style,
    onInput$,
    ref,
    ...attributes
  }) => {
    const offsetLocal = useSignal<number | string>(0);
    const offset = useComputed$(() => (offsetProp === undefined ? offsetLocal.value : offsetProp));

    const setOffset = $(async (next: number | string) => {
      if (offsetProp === undefined) offsetLocal.value = next;
      await onOffsetChange$?.(next);
    });

    const currentOffset = offset.value;
    const offsetInput = useSignal<HTMLInputElement>();

    return (
      <input
        type="number"
        aria-label="Offset"
        ref={(element) => {
          offsetInput.value = element;
          if (ref) ref.value = element;
        }}
        value={modelText.shown(offsetInput.value, currentOffset, { number: true })}
        onInput$={[
          ...syncListeners(onInput$),
          $((event, element) => {
            setOffset(modelText.read(element, { number: true }));
            runListeners(onInput$, event, element);
          }),
        ]}
        class={className}
        style={style}
        {...attributes}
      />
    );
  },
);
