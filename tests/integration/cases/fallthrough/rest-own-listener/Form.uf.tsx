import { ref } from "@uxfront/unframework";

import Box from "./Box.uf.tsx";
import Check from "./Check.uf.tsx";

export default function Form() {
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  // No ancestor listens to `change`: Qwik runs an ancestor's listener before a consumer's where
  // the component listens to `change` itself (ADR-0138).
  return (
    <section aria-label="Form">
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
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
