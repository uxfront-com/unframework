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
>(({ class: className, style, onChange$, ref, ...attributes }) => {
  const top = useSignal(200);
  const level = useSignal(150);

  const currentLevel = level.value;
  const levelInput = useSignal<HTMLInputElement>();

  return (
    <input
      type="range"
      aria-label="Lazy after, root"
      max={top.value}
      ref={(element) => {
        levelInput.value = element;
        if (ref) ref.value = element;
      }}
      onChange$={[
        ...syncListeners(onChange$),
        $((event, element) => {
          level.value = modelText.read(element, { lazy: true, number: true });
          runListeners(onChange$, event, element);
        }),
      ]}
      class={className}
      style={style}
      {...attributes}
      value={
        attributes.value ??
        modelText.shown(levelInput.value, currentLevel, { lazy: true, number: true })
      }
    />
  );
});
