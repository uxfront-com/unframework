import Offset from "./Offset";
import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { looseToNumber, useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type ThermostatAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Thermostat({ className, style, ...attributes }: ThermostatAttributes) {
  const [temp, setTemp] = useState<number | string>(1);
  const tempRef = useRef(temp);
  const [step, setStep] = useState<number | string>(1);
  const [limit, setLimit] = useState<number | string>(1);
  const [offset, setOffset] = useState<number | string>(1);
  const [edits, setEdits] = useState(0);
  const editsRef = useRef(edits);
  const [limitField, setLimitDraft] = useModelDraft(limit);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        setLimit(looseToNumber((event.currentTarget as HTMLInputElement).value) as typeof limit);
        setLimitDraft(null);
      }),
  );

  const tempField = useModelText(
    temp,
    (value) => {
      tempRef.current = value;
      setTemp(tempRef.current);
    },
    { number: true, owned: true },
  );
  const stepField = useModelText(step, setStep, { number: true });

  return (
    <section aria-label="Thermostat" className={className} style={style} {...attributes}>
      <label>
        Temperature
        <input type="number" {...tempField} />
      </label>
      <label>
        Step
        <input
          type="number"
          value={stepField.value}
          onFocus={stepField.onFocus}
          onBlur={stepField.onBlur}
          onInput={(event) => {
            stepField.onInput(event);
            editsRef.current = editsRef.current + 1;
            setEdits(editsRef.current);
          }}
        />
      </label>
      <label>
        Limit
        <input
          type="number"
          value={limitField.value}
          ref={inputListeners}
          onInput={(event) => {
            limitField.onInput(event);
            editsRef.current = editsRef.current + 1;
            setEdits(editsRef.current);
          }}
        />
      </label>
      <Offset offset={offset} onOffsetChange={setOffset} />
      <output>
        [{temp}] [{step}] [{limit}] [{offset}] {typeof temp}
      </output>
      <p>Edits: {edits}</p>
      <button
        type="button"
        onClick={() => {
          tempRef.current = 10;
          setTemp(tempRef.current);
        }}
      >
        Ten
      </button>
    </section>
  );
}
