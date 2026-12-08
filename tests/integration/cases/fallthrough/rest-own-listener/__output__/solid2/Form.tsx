import Box from "./Box";
import Check from "./Check";
import { KeyedFor } from "./_unframework/KeyedFor";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Form(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [log, setLog] = createState<string[]>([]);

  function record(line: string) {
    setLog([...log(), line]);
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  return (
    <section aria-label="Form" {...props}>
      <Check
        label="Agree"
        title="Agree to the terms"
        onToggled={() => record("agree: toggled")}
        onChange={(event) => change("agree", event)}
      />
      <Box
        label="Subscribe"
        title="Subscribe to the newsletter"
        onToggled={() => record("subscribe: toggled")}
        onChange={(event) => change("subscribe", event)}
      />
      <ol aria-label="Log">
        <KeyedFor each={log()} by={(entry, index) => index}>
          {(entry) => <li>{entry.value}</li>}
        </KeyedFor>
      </ol>
    </section>
  );
}
