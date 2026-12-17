import MovedSlot from "./MovedSlot";
import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Slots(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [both, setBoth] = createState<number | string>(1);
  const [one, setOne] = createState<number | string>(1);
  const [moved, setMoved] = createState<number | string>(1);

  return (
    <section aria-label="Slots" {...props}>
      <TwiceSlot label="Twice">
        <input
          type="number"
          aria-label="Both"
          value={/* @static */ untrack(both)}
          ref={modelText(both, setBoth, { number: true })}
        />
      </TwiceSlot>
      <OneRowSlot label="Row">
        <input
          type="number"
          aria-label="One"
          value={/* @static */ untrack(one)}
          ref={modelText(one, setOne, { number: true })}
        />
      </OneRowSlot>
      <MovedSlot label="Place">
        <input
          type="number"
          aria-label="Moved"
          value={/* @static */ untrack(moved)}
          ref={modelText(moved, setMoved, { number: true })}
        />
      </MovedSlot>
      <output>
        [{both()}] [{one()}] [{moved()}]
      </output>
    </section>
  );
}
