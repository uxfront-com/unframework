import { KeyedFor } from "./_unframework/KeyedFor";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

const columns = ["1", "2"];

export default function Grid(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [size, setSize] = createSignal<number | string>(1);
  const [rows, setRows] = createSignal(["a", "b"]);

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
                  value={untrack(size)}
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
