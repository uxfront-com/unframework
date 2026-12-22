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

export interface GuestFieldModels {
  name?: string;
  onNameChange$?: QRL<(name: string) => void>;
}

export default component$<
  GuestFieldModels &
    Omit<PropsOf<"input">, "name" | "onNameChange$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ name: nameProp, onNameChange$, class: className, style, onInput$, ...attributes }) => {
  const nameLocal = useSignal<string>("");
  const name = useComputed$(() => (nameProp === undefined ? nameLocal.value : nameProp));

  const setName = $(async (next: string) => {
    if (nameProp === undefined) nameLocal.value = next;
    await onNameChange$?.(next);
  });

  const currentName = name.value;

  return (
    <input
      type="text"
      aria-label="Guest"
      value={currentName}
      onInput$={[
        ...syncListeners(onInput$),
        $((event, element) => {
          setName(element.value);
          runListeners(onInput$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
    />
  );
});
