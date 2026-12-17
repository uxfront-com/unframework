import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type GridAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

const columns = ["1", "2"];

export default function Grid({ className, style, ...attributes }: GridAttributes) {
  const [size, setSize] = useState<number | string>(1);
  const [rows, setRows] = useState(["a", "b"]);
  const rowsRef = useRef(rows);
  const sizeField = useModelText(size, setSize, { number: true });

  return (
    <section aria-label="Grid" className={className} style={style} {...attributes}>
      {rows.map((row) => (
        <p key={row}>
          {columns.map((column) => (
            <input key={column} type="number" aria-label={`${row}${column}`} {...sizeField} />
          ))}
        </p>
      ))}
      <button
        type="button"
        onClick={() => {
          rowsRef.current = [...rowsRef.current].reverse();
          setRows(rowsRef.current);
        }}
      >
        Reverse
      </button>
      <button
        type="button"
        onClick={() => {
          rowsRef.current = ["b"];
          setRows(rowsRef.current);
        }}
      >
        Drop
      </button>
      <button
        type="button"
        onClick={() => {
          rowsRef.current = ["a", "b"];
          setRows(rowsRef.current);
        }}
      >
        Restore
      </button>
      <output>[{size}]</output>
    </section>
  );
}
