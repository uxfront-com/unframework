import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { Transition } from "./_unframework/Transition";
import { clearedRef } from "./_unframework/clearedRef";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Faded(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [one, setOne] = createState<number | string>(1);
  const [both, setBoth] = createState<number | string>(1);
  const [bare, setBare] = createState<number | string>(1);
  let oneField: HTMLInputElement | null = null;
  let bothField: HTMLInputElement | null = null;
  const [held, setHeld] = createState("");

  return (
    <section aria-label="Faded" {...props}>
      <OneRowSlot label="Row">
        <Transition name="fade">
          <input
            type="number"
            aria-label="One"
            ref={[
              clearedRef(
                (element) => {
                  oneField = element;
                },
                () => {
                  oneField = null;
                },
              ),
              modelText(one, setOne, { number: true }),
            ]}
            value={/* @static */ untrack(one)}
          />
        </Transition>
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <Transition name="fade">
          <input
            type="number"
            aria-label="Both"
            ref={[
              clearedRef(
                (element) => {
                  bothField = element;
                },
                () => {
                  bothField = null;
                },
              ),
              modelText(both, setBoth, { number: true }),
            ]}
            value={/* @static */ untrack(both)}
          />
        </Transition>
      </TwiceSlot>
      <TwiceSlot label="Bare">
        <Transition name="fade">
          <input
            type="number"
            aria-label="Bare"
            value={/* @static */ untrack(bare)}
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
