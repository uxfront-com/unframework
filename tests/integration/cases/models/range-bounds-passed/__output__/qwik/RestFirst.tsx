import { modelText } from "./_unframework/modelText";
import { runListeners, syncListeners } from "./_unframework/runListeners";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type Signal,
  component$,
  useSignal,
} from "@qwik.dev/core";

interface RestFirstProps {
  name: string;
  start: number;
}

export default component$<
  RestFirstProps &
    Omit<PropsOf<"input">, "name" | "start" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(({ name, start, class: className, style, onInput$, ref, ...attributes }) => {
  const level = useSignal(start);

  const currentLevel = level.value;
  const levelInput = useSignal<HTMLInputElement>();

  return (
    <label {...scopeAttributes(attributes)} ref={ref}>
      {name}{" "}
      <input
        type="range"
        ref={levelInput}
        onInput$={[
          ...syncListeners(onInput$),
          $((event, element) => {
            level.value = modelText.read(element, { number: true });
            runListeners(onInput$, event, element);
          }),
        ]}
        class={className}
        style={style}
        {...restAttributes(attributes)}
        value={
          attributes.value ?? modelText.shown(levelInput.value, currentLevel, { number: true })
        }
      />
    </label>
  );
});

/** What the consumer passes, but the scope attributes its root keeps. */
function restAttributes(attributes: PropsOf<"input">): PropsOf<"input"> {
  return Object.fromEntries(
    Object.entries(attributes).filter(([key]) => !key.startsWith("data-uf-")),
  );
}
