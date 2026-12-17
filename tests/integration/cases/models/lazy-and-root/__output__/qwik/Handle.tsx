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

export interface HandleModels {
  handle?: string;
  onHandleChange$?: QRL<(handle: string) => void>;
}

export default component$<
  HandleModels &
    Omit<PropsOf<"input">, "handle" | "onHandleChange$" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(
  ({
    handle: handleProp,
    onHandleChange$,
    class: className,
    style,
    onInput$,
    ref,
    ...attributes
  }) => {
    const handleLocal = useSignal<string>("");
    const handle = useComputed$(() => (handleProp === undefined ? handleLocal.value : handleProp));

    const setHandle = $(async (next: string) => {
      if (handleProp === undefined) handleLocal.value = next;
      await onHandleChange$?.(next);
    });

    const currentHandle = handle.value;
    const handleInput = useSignal<HTMLInputElement>();

    return (
      <input
        type="text"
        aria-label="Handle"
        ref={(element) => {
          handleInput.value = element;
          if (ref) ref.value = element;
        }}
        value={modelText.shown(handleInput.value, currentHandle, { trim: true })}
        onInput$={[
          ...syncListeners(onInput$),
          $((event, element) => {
            setHandle(modelText.read(element, { trim: true }));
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
