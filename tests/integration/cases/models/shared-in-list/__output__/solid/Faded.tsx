import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { Transition } from "./_unframework/Transition";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, onCleanup, untrack } from "solid-js";

export default function Faded(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [one, setOne] = createSignal<number | string>(1);
  const [both, setBoth] = createSignal<number | string>(1);
  const [bare, setBare] = createSignal<number | string>(1);
  let oneField: HTMLInputElement | null = null;
  let bothField: HTMLInputElement | null = null;
  const [held, setHeld] = createSignal("");

  return (
    <section aria-label="Faded" {...props}>
      <OneRowSlot label="Row">
        <Transition name="fade">
          <input
            type="number"
            aria-label="One"
            ref={(element) => {
              oneField = element;
              onCleanup(() => {
                oneField = null;
              });
              modelText(one, setOne, { number: true })(element);
            }}
            value={untrack(one)}
          />
        </Transition>
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <Transition name="fade">
          <input
            type="number"
            aria-label="Both"
            ref={(element) => {
              bothField = element;
              onCleanup(() => {
                bothField = null;
              });
              modelText(both, setBoth, { number: true })(element);
            }}
            value={untrack(both)}
          />
        </Transition>
      </TwiceSlot>
      <TwiceSlot label="Bare">
        <Transition name="fade">
          <input
            type="number"
            aria-label="Bare"
            value={untrack(bare)}
            ref={modelText(bare, setBare, { number: true })}
          />
        </Transition>
      </TwiceSlot>
      <button type="button" onClick={() => oneField?.focus()}>
        Focus
      </button>
      <button type="button" onClick={() => setHeld(bothField?.tagName ?? "")}>
        Check
      </button>
      <output>
        [{one()}] [{both()}] [{bare()}] {held()}
      </output>
    </section>
  );
}
