import LazyRoot from "./LazyRoot";
import MaxRoot from "./MaxRoot";
import MinRoot from "./MinRoot";
import SpreadRoot from "./SpreadRoot";
import StepRoot from "./StepRoot";
import { modelText } from "./_unframework/modelText";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"form">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const top = useSignal(200);
  const low = useSignal(-50);
  const fine = useSignal(0.5);
  const bounds = useSignal<{ max: number }>({ max: 200 });
  const level = useSignal(150);
  const cold = useSignal(-20);
  const half = useSignal(2.5);

  const currentLevel = level.value;
  const levelInput = useSignal<HTMLInputElement>();
  const levelInput_1 = useSignal<HTMLInputElement>();
  const levelInput_2 = useSignal<HTMLInputElement>();
  const levelInput_3 = useSignal<HTMLInputElement>();
  const currentCold = cold.value;
  const coldInput = useSignal<HTMLInputElement>();
  const coldInput_1 = useSignal<HTMLInputElement>();
  const currentHalf = half.value;
  const halfInput = useSignal<HTMLInputElement>();
  const halfInput_1 = useSignal<HTMLInputElement>();
  const levelInput_4 = useSignal<HTMLInputElement>();

  return (
    <form aria-label="Mixer" class={className} style={style} {...attributes}>
      <input
        type="range"
        aria-label="Max after"
        max={top.value}
        ref={levelInput}
        value={modelText.shown(levelInput.value, currentLevel, { number: true })}
        onInput$={(_, element) => (level.value = modelText.read(element, { number: true }))}
      />
      <input
        type="range"
        aria-label="Max before"
        max={top.value}
        ref={levelInput_1}
        value={modelText.shown(levelInput_1.value, currentLevel, { number: true })}
        onInput$={(_, element) => (level.value = modelText.read(element, { number: true }))}
      />
      <input
        type="range"
        aria-label="Lazy after"
        max={top.value}
        ref={levelInput_2}
        value={modelText.shown(levelInput_2.value, currentLevel, { lazy: true, number: true })}
        onChange$={(_, element) =>
          (level.value = modelText.read(element, { lazy: true, number: true }))
        }
      />
      <input
        type="range"
        aria-label="Lazy before"
        max={top.value}
        ref={levelInput_3}
        value={modelText.shown(levelInput_3.value, currentLevel, { lazy: true, number: true })}
        onChange$={(_, element) =>
          (level.value = modelText.read(element, { lazy: true, number: true }))
        }
      />
      <input
        type="range"
        aria-label="Min after"
        min={low.value}
        ref={coldInput}
        value={modelText.shown(coldInput.value, currentCold, { number: true })}
        onInput$={(_, element) => (cold.value = modelText.read(element, { number: true }))}
      />
      <input
        type="range"
        aria-label="Min before"
        min={low.value}
        ref={coldInput_1}
        value={modelText.shown(coldInput_1.value, currentCold, { number: true })}
        onInput$={(_, element) => (cold.value = modelText.read(element, { number: true }))}
      />
      <input
        type="range"
        aria-label="Step after"
        step={fine.value}
        ref={halfInput}
        value={modelText.shown(halfInput.value, currentHalf, { number: true })}
        onInput$={(_, element) => (half.value = modelText.read(element, { number: true }))}
      />
      <input
        type="range"
        aria-label="Step before"
        step={fine.value}
        ref={halfInput_1}
        value={modelText.shown(halfInput_1.value, currentHalf, { number: true })}
        onInput$={(_, element) => (half.value = modelText.read(element, { number: true }))}
      />
      <input
        type="range"
        aria-label="Spread after"
        max={bounds.value.max}
        ref={levelInput_4}
        value={modelText.shown(levelInput_4.value, currentLevel, { number: true })}
        onInput$={(_, element) => (level.value = modelText.read(element, { number: true }))}
      />
      <MaxRoot />
      <LazyRoot />
      <MinRoot />
      <StepRoot />
      <SpreadRoot />
      <output>
        {level.value} {cold.value} {half.value}
      </output>
    </form>
  );
});
