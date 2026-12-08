import Box from "./Box";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Order(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [agreed, setAgreed] = createState(false);
  const [log, setLog] = createState<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  return (
    <section aria-label="Order" {...props}>
      <form aria-label="Choices" onChange={() => record("form change")}>
        <input
          type="checkbox"
          aria-label="A"
          checked={agreed()}
          onChange={(event_1) => setAgreed(event_1.currentTarget.checked)}
          onChange={() => record(`a own ${agreed()}`)}
        />
        <input
          type="checkbox"
          aria-label="B"
          ref={(element) => {
            element.addEventListener("change", () => record("b one"));
            element.addEventListener("change", () => record("b once"), { once: true });
          }}
        />
        <Box
          label="C"
          onPress={() => record("c own")}
          onClick={(event) => event.preventDefault()}
        />
      </form>
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(entry, index) => index}>
          {(entry) => <li>{entry.value}</li>}
        </KeyedFor>
      </ol>
    </section>
  );
}
