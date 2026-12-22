import LazyRoot from "./LazyRoot";
import MaxRoot from "./MaxRoot";
import MinRoot from "./MinRoot";
import SpreadRoot from "./SpreadRoot";
import StepRoot from "./StepRoot";
import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { looseToNumber, useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type MixerAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

export default function Mixer({ className, style, ...attributes }: MixerAttributes) {
  const [top] = useState(200);
  const [low] = useState(-50);
  const [fine] = useState(0.5);
  const [bounds] = useState<{ max: number }>({ max: 200 });
  const [level, setLevel] = useState(150);
  const [cold, setCold] = useState(-20);
  const [half, setHalf] = useState(2.5);
  const [levelField, setLevelDraft] = useModelDraft(level);
  const [levelField_1, setLevelDraft_1] = useModelDraft(level);

  const [lazyAfterListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setLevel(looseToNumber((event.currentTarget as HTMLInputElement).value) as typeof level);
        setLevelDraft(null);
      }),
  );

  const [lazyBeforeListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setLevel(looseToNumber((event.currentTarget as HTMLInputElement).value) as typeof level);
        setLevelDraft_1(null);
      }),
  );

  const levelField_2 = useModelText(level, setLevel, { number: true });
  const levelField_3 = useModelText(level, setLevel, { number: true });
  const coldField = useModelText(cold, setCold, { number: true });
  const coldField_1 = useModelText(cold, setCold, { number: true });
  const halfField = useModelText(half, setHalf, { number: true });
  const halfField_1 = useModelText(half, setHalf, { number: true });
  const levelField_4 = useModelText(level, setLevel, { number: true });

  return (
    <form aria-label="Mixer" className={className} style={style} {...attributes}>
      <input type="range" aria-label="Max after" {...levelField_2} max={top} />
      <input type="range" aria-label="Max before" max={top} {...levelField_3} />
      <input
        type="range"
        aria-label="Lazy after"
        {...levelField}
        ref={lazyAfterListeners}
        max={top}
      />
      <input
        type="range"
        aria-label="Lazy before"
        max={top}
        {...levelField_1}
        ref={lazyBeforeListeners}
      />
      <input type="range" aria-label="Min after" {...coldField} min={low} />
      <input type="range" aria-label="Min before" min={low} {...coldField_1} />
      <input type="range" aria-label="Step after" {...halfField} step={fine} />
      <input type="range" aria-label="Step before" step={fine} {...halfField_1} />
      <input type="range" aria-label="Spread after" {...levelField_4} max={bounds.max} />
      <MaxRoot />
      <LazyRoot />
      <MinRoot />
      <StepRoot />
      <SpreadRoot />
      <output>
        {level} {cold} {half}
      </output>
    </form>
  );
}
