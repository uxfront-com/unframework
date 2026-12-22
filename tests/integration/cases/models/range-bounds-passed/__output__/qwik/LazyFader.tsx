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

interface LazyFaderProps {
  start: number;
}

export default component$<
  LazyFaderProps &
    Omit<PropsOf<"input">, "start" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(({ start, class: className, style, onChange$, ref, ...attributes }) => {
  const level = useSignal(start);

  const currentLevel = level.value;
  const levelInput = useSignal<HTMLInputElement>();

  return (
    <input
      type="range"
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
