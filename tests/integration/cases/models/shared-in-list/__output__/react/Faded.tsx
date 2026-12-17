import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { Transition } from "./_unframework/Transition";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type FadedAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Faded({ className, style, ...attributes }: FadedAttributes) {
  const [one, setOne] = useState<number | string>(1);
  const [both, setBoth] = useState<number | string>(1);
  const [bare, setBare] = useState<number | string>(1);
  const oneField = useRef<HTMLInputElement>(null);
  const bothField = useRef<HTMLInputElement>(null);
  const [held, setHeld] = useState("");
  const heldRef = useRef(held);
  const oneField_1 = useModelText(one, setOne, { number: true });
  const bothField_1 = useModelText(both, setBoth, { number: true });
  const bareField = useModelText(bare, setBare, { number: true });

  return (
    <section aria-label="Faded" className={className} style={style} {...attributes}>
      <OneRowSlot label="Row">
        <Transition name="fade">
          <input type="number" aria-label="One" ref={oneField} {...oneField_1} />
        </Transition>
      </OneRowSlot>
      <TwiceSlot label="Twice">
        <Transition name="fade">
          <input type="number" aria-label="Both" ref={bothField} {...bothField_1} />
        </Transition>
      </TwiceSlot>
      <TwiceSlot label="Bare">
        <Transition name="fade">
          <input type="number" aria-label="Bare" {...bareField} />
        </Transition>
      </TwiceSlot>
      <button type="button" onClick={() => oneField.current?.focus()}>
        Focus
      </button>
      <button
        type="button"
        onClick={() => {
          heldRef.current = bothField.current?.tagName ?? "";
          setHeld(heldRef.current);
        }}
      >
        Check
      </button>
      <output>
        [{one}] [{both}] [{bare}] {held}
      </output>
    </section>
  );
}
