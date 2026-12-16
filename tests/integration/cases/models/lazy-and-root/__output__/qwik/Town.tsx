import { modelText } from "./_unframework/modelText";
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

export interface TownEvents {
  onHeard$?: QRL<(line: string) => void>;
}

export interface TownModels {
  town?: string;
  onTownChange$?: QRL<(town: string) => void>;
}

export default component$<
  TownEvents &
    TownModels &
    Omit<PropsOf<"label">, "onHeard$" | "town" | "onTownChange$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ onHeard$, town: townProp, onTownChange$, class: className, style, ...attributes }) => {
  const townLocal = useSignal<string>("");
  const town = useComputed$(() => (townProp === undefined ? townLocal.value : townProp));

  const setTown = $(async (next: string) => {
    if (townProp === undefined) townLocal.value = next;
    await onTownChange$?.(next);
  });

  const currentTown = town.value;
  const townInput = useSignal<HTMLInputElement>();

  return (
    <label class={className} style={style} {...attributes}>
      Town
      <input
        type="text"
        ref={townInput}
        value={modelText.shown(townInput.value, currentTown, { lazy: true })}
        onChange$={[
          $((_, element) => setTown(modelText.read(element, { lazy: true }))),
          $(() => onHeard$?.(`town ${town.value}`)),
        ]}
      />
    </label>
  );
});
