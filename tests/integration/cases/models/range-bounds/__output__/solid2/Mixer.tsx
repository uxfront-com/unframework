import LazyRoot from "./LazyRoot";
import MaxRoot from "./MaxRoot";
import MinRoot from "./MinRoot";
import SpreadRoot from "./SpreadRoot";
import StepRoot from "./StepRoot";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Mixer(
  props: Omit<ComponentProps<"form">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [top] = createState(200);
  const [low] = createState(-50);
  const [fine] = createState(0.5);
  const [bounds] = createState<{ max: number }>({ max: 200 });
  const [level, setLevel] = createState(150);
  const [cold, setCold] = createState(-20);
  const [half, setHalf] = createState(2.5);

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
