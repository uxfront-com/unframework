import Offset from "./Offset";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function Thermostat(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [temp, setTemp] = createSignal<number | string>(1);
  const [step, setStep] = createSignal<number | string>(1);
  const [limit, setLimit] = createSignal<number | string>(1);
  const [offset, setOffset] = createSignal<number | string>(1);
  const [edits, setEdits] = createSignal(0);

  return (
    <section aria-label="Thermostat" {...props}>
      <label>
        Temperature
        <input
          type="number"
          value={untrack(temp)}
          ref={modelText(temp, setTemp, { number: true })}
        />
      </label>
      <label>
        Step
        <input
          type="number"
          value={untrack(step)}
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
          value={untrack(limit)}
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
