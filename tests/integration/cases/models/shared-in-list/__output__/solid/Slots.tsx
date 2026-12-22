import MovedSlot from "./MovedSlot";
import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function Slots(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [both, setBoth] = createSignal<number | string>(1);
  const [one, setOne] = createSignal<number | string>(1);
  const [moved, setMoved] = createSignal<number | string>(1);

  return (
    <section aria-label="Slots" {...props}>
      <TwiceSlot label="Twice">
        <input
          type="number"
          aria-label="Both"
          value={untrack(both)}
          ref={modelText(both, setBoth, { number: true })}
        />
      </TwiceSlot>
      <OneRowSlot label="Row">
        <input
          type="number"
          aria-label="One"
          value={untrack(one)}
          ref={modelText(one, setOne, { number: true })}
        />
      </OneRowSlot>
      <MovedSlot label="Place">
        <input
          type="number"
          aria-label="Moved"
          value={untrack(moved)}
          ref={modelText(moved, setMoved, { number: true })}
        />
      </MovedSlot>
      <output>
        [{both()}] [{one()}] [{moved()}]
      </output>
    </section>
  );
}
