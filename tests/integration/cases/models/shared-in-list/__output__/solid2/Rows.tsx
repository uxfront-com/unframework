import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

const rows = ["a", "b"];

export default function Rows(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [many, setMany] = createState<number | string>(1);

  return (
    <section aria-label="Rows" {...props}>
      <KeyedFor each={rows} by={(row) => row}>
        {(row) => (
          <input
            type="number"
            aria-label={`Many ${row.value}`}
            value={/* @static */ untrack(many)}
            ref={modelText(many, setMany, { number: true })}
          />
        )}
      </KeyedFor>
    </section>
  );
}
