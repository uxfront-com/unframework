import MovedSlot from "./MovedSlot";
import OneRowSlot from "./OneRowSlot";
import TwiceSlot from "./TwiceSlot";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type SlotsAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Slots({ className, style, ...attributes }: SlotsAttributes) {
  const [both, setBoth] = useState<number | string>(1);
  const [one, setOne] = useState<number | string>(1);
  const [moved, setMoved] = useState<number | string>(1);
  const bothField = useModelText(both, setBoth, { number: true });
  const oneField = useModelText(one, setOne, { number: true });
  const movedField = useModelText(moved, setMoved, { number: true });

  return (
    <section aria-label="Slots" className={className} style={style} {...attributes}>
      <TwiceSlot label="Twice">
        <input type="number" aria-label="Both" {...bothField} />
      </TwiceSlot>
      <OneRowSlot label="Row">
        <input type="number" aria-label="One" {...oneField} />
      </OneRowSlot>
      <MovedSlot label="Place">
        <input type="number" aria-label="Moved" {...movedField} />
      </MovedSlot>
      <output>
        [{both}] [{one}] [{moved}]
      </output>
    </section>
  );
}
