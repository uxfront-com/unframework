import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useState } from "react";

export type RowsAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

const rows = ["a", "b"];

export default function Rows({ className, style, ...attributes }: RowsAttributes) {
  const [many, setMany] = useState<number | string>(1);
  const manyField = useModelText(many, setMany, { number: true });

  return (
    <section aria-label="Rows" className={className} style={style} {...attributes}>
      {rows.map((row) => (
        <input key={row} type="number" aria-label={`Many ${row}`} {...manyField} />
      ))}
    </section>
  );
}
