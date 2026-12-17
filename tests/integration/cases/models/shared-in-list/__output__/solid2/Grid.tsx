import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

const columns = ["1", "2"];

export default function Grid(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [size, setSize] = createState<number | string>(1);
  const [rows, setRows] = createState(["a", "b"]);

  return (
    <section aria-label="Grid" {...props}>
      <KeyedFor each={rows()} by={(row) => row}>
        {(row) => (
          <p>
            <KeyedFor each={columns} by={(column) => column}>
              {(column) => (
                <input
                  type="number"
                  aria-label={`${row.value}${column.value}`}
                  value={/* @static */ untrack(size)}
                  ref={modelText(size, setSize, { number: true })}
                />
              )}
            </KeyedFor>
          </p>
        )}
      </KeyedFor>
      <button type="button" onClick={() => setRows([...rows()].reverse())}>
        Reverse
      </button>
      <button type="button" onClick={() => setRows(["b"])}>
        Drop
      </button>
      <button type="button" onClick={() => setRows(["a", "b"])}>
        Restore
      </button>
      <output>[{size()}]</output>
    </section>
  );
}
