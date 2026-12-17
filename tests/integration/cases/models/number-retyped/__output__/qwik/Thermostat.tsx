import Offset from "./Offset";
import { modelText } from "./_unframework/modelText";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const temp = useSignal<number | string>(1);
  const step = useSignal<number | string>(1);
  const limit = useSignal<number | string>(1);
  const offset = useSignal<number | string>(1);
  const edits = useSignal(0);

  const currentTemp = temp.value;
  const tempInput = useSignal<HTMLInputElement>();
  const currentStep = step.value;
  const stepInput = useSignal<HTMLInputElement>();
  const currentLimit = limit.value;
  const limitInput = useSignal<HTMLInputElement>();

  return (
    <section aria-label="Thermostat" class={className} style={style} {...attributes}>
      <label>
        Temperature
        <input
          type="number"
          ref={tempInput}
          value={modelText.shown(tempInput.value, currentTemp, { number: true })}
          onInput$={(_, element) => (temp.value = modelText.read(element, { number: true }))}
        />
      </label>
      <label>
        Step
        <input
          type="number"
          ref={stepInput}
          value={modelText.shown(stepInput.value, currentStep, { number: true })}
          onInput$={[
            $((_, element) => (step.value = modelText.read(element, { number: true }))),
            $(() => {
              edits.value = edits.value + 1;
            }),
          ]}
        />
      </label>
      <label>
        Limit
        <input
          type="number"
          ref={limitInput}
          value={modelText.shown(limitInput.value, currentLimit, { lazy: true, number: true })}
          onChange$={(_, element) =>
            (limit.value = modelText.read(element, { lazy: true, number: true }))
          }
          onInput$={() => {
            edits.value = edits.value + 1;
          }}
        />
      </label>
      <Offset offset={offset.value} onOffsetChange$={(value) => (offset.value = value)} />
      <output>
        [{temp.value}] [{step.value}] [{limit.value}] [{offset.value}] {typeof temp.value}
      </output>
      <p>Edits: {edits.value}</p>
      <button
        type="button"
        onClick$={() => {
          temp.value = 10;
        }}
      >
        Ten
      </button>
    </section>
  );
});
