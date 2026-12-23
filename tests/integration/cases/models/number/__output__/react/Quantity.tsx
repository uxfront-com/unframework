import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type QuantityAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Quantity({ className, style, ...attributes }: QuantityAttributes) {
  const [count, setCount] = useState<number | string>(2);
  const countRef = useRef(count);
  const [volume, setVolume] = useState(5);
  const countField = useModelText(
    count,
    (value) => {
      countRef.current = value;
      setCount(countRef.current);
    },
    { number: true, owned: true },
  );
  const volumeField = useModelText(volume, setVolume, { number: true });

  return (
    <section aria-label="Order" className={className} style={style} {...attributes}>
      <input type="number" aria-label="Count" min="0" {...countField} />
      <input type="range" aria-label="Volume" min="0" max="10" {...volumeField} />
      <output>
        Next: {Number(count) + 1}, volume {volume + 1}
      </output>
      <button
        type="button"
        onClick={() => {
          countRef.current = 10;
          setCount(countRef.current);
        }}
      >
        Ten
      </button>
    </section>
  );
}
