import Saver from "./Saver";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Scheduler(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [log, setLog] = createState<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  return (
    <section aria-label="Scheduler" {...props}>
      <Saver label="Later" onSave={(label) => setTimeout(() => record(`timer ${label}`), 0)} />
      <Saver
        label="Soon"
        onSave={(label) => {
          record(`now ${label}`);
          requestAnimationFrame(() => record(`frame ${label}`));
        }}
      />
      <Saver label="Native" onClick={() => setTimeout(() => record("timer click"), 0)} />
      <Saver label="Plain" onSave={(label) => record(`plain ${label}`)} />
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(entry, index) => index}>
          {(entry) => <li>{entry.value}</li>}
        </KeyedFor>
      </ol>
    </section>
  );
}
