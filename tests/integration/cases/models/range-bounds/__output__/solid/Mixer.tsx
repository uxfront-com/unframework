import LazyRoot from "./LazyRoot";
import MaxRoot from "./MaxRoot";
import MinRoot from "./MinRoot";
import SpreadRoot from "./SpreadRoot";
import StepRoot from "./StepRoot";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function Mixer(
  props: Omit<ComponentProps<"form">, "style"> & { style?: JSX.CSSProperties },
) {
  const [top] = createSignal(200);
  const [low] = createSignal(-50);
  const [fine] = createSignal(0.5);
  const [bounds] = createSignal<{ max: number }>({ max: 200 });
  const [level, setLevel] = createSignal(150);
  const [cold, setCold] = createSignal(-20);
  const [half, setHalf] = createSignal(2.5);

  return (
    <form aria-label="Mixer" {...props}>
      <input
        type="range"
        aria-label="Max after"
        max={top()}
        value={untrack(level)}
        ref={modelText(level, setLevel, { number: true })}
      />
      <input
        type="range"
        aria-label="Max before"
        max={top()}
        value={untrack(level)}
        ref={modelText(level, setLevel, { number: true })}
      />
      <input
        type="range"
        aria-label="Lazy after"
        max={top()}
        value={untrack(level)}
        ref={modelText(level, setLevel, { lazy: true, number: true })}
      />
      <input
        type="range"
        aria-label="Lazy before"
        max={top()}
        value={untrack(level)}
        ref={modelText(level, setLevel, { lazy: true, number: true })}
      />
      <input
        type="range"
        aria-label="Min after"
        min={low()}
        value={untrack(cold)}
        ref={modelText(cold, setCold, { number: true })}
      />
      <input
        type="range"
        aria-label="Min before"
        min={low()}
        value={untrack(cold)}
        ref={modelText(cold, setCold, { number: true })}
      />
      <input
        type="range"
        aria-label="Step after"
        step={fine()}
        value={untrack(half)}
        ref={modelText(half, setHalf, { number: true })}
      />
      <input
        type="range"
        aria-label="Step before"
        step={fine()}
        value={untrack(half)}
        ref={modelText(half, setHalf, { number: true })}
      />
      <input
        type="range"
        aria-label="Spread after"
        max={bounds().max}
        value={untrack(level)}
        ref={modelText(level, setLevel, { number: true })}
      />
      <MaxRoot />
      <LazyRoot />
      <MinRoot />
      <StepRoot />
      <SpreadRoot />
      <output>
        {level()} {cold()} {half()}
      </output>
    </form>
  );
}
