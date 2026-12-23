import { KeyedFor } from "./_unframework/KeyedFor";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

const rows = ["a", "b"];

export default function Rows(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [many, setMany] = createSignal<number | string>(1);

  return (
    <section aria-label="Rows" {...props}>
      <KeyedFor each={rows} by={(row) => row}>
        {(row) => (
          <input
            type="number"
            aria-label={`Many ${row.value}`}
            value={untrack(many)}
            ref={modelText(many, setMany, { number: true })}
          />
        )}
      </KeyedFor>
    </section>
  );
}
