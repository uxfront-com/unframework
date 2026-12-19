import { ref } from "@uxfront/unframework";

import Saver from "./Saver.uf.tsx";

export default function Scheduler() {
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  return (
    <section aria-label="Scheduler">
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
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
