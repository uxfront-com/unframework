import Offset from "./Offset";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Thermostat(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [temp, setTemp] = createState<number | string>(1);
  const [step, setStep] = createState<number | string>(1);
  const [limit, setLimit] = createState<number | string>(1);
  const [offset, setOffset] = createState<number | string>(1);
  const [edits, setEdits] = createState(0);

  return (
    <section aria-label="Thermostat" {...props}>
      <label>
        Temperature
        <input
          type="number"
          value={/* @static */ untrack(temp)}
          ref={modelText(temp, setTemp, { number: true })}
        />
      </label>
      <label>
        Step
        <input
          type="number"
          value={/* @static */ untrack(step)}
          ref={modelText(step, setStep, { number: true })}
          onInput={() => {
            setEdits(edits() + 1);
          }}
        />
      </label>
      <label>
        Limit
        <input
          type="number"
          value={/* @static */ untrack(limit)}
          ref={modelText(limit, setLimit, { lazy: true, number: true })}
          onInput={() => {
            setEdits(edits() + 1);
          }}
        />
      </label>
      <Offset offset={offset()} onOffsetChange={setOffset} />
      <output>
        [{temp()}] [{step()}] [{limit()}] [{offset()}] {typeof temp()}
      </output>
      <p>Edits: {edits()}</p>
      <button
        type="button"
        onClick={() => {
          setTemp(10);
        }}
      >
        Ten
      </button>
    </section>
  );
}
