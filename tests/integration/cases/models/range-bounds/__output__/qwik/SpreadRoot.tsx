import { modelText } from "./_unframework/modelText";
import { runListeners, syncListeners } from "./_unframework/runListeners";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type Signal,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"input">, "class" | "style" | "ref"> & {
    class?: ClassList;
    style?: CSSProperties;
    ref?: Signal<Element | undefined>;
  }
>(({ class: className, style, onInput$, ref, ...attributes }) => {
  const bounds = useSignal<{ max: number }>({ max: 200 });
  const level = useSignal(150);

  const currentLevel = level.value;
  const levelInput = useSignal<HTMLInputElement>();

  return (
    <input
      type="range"
      aria-label="Spread after, root"
      max={bounds.value.max}
      ref={(element) => {
        levelInput.value = element;
        if (ref) ref.value = element;
      }}
      onInput$={[
        ...syncListeners(onInput$),
        $((event, element) => {
          level.value = modelText.read(element, { number: true });
          runListeners(onInput$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
      value={attributes.value ?? modelText.shown(levelInput.value, currentLevel, { number: true })}
    />
  );
});
