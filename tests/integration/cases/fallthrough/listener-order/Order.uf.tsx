import { ref } from "@uxfront/unframework";

import Box from "./Box.uf.tsx";

export default function Order() {
  const agreed = ref(false);
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  return (
    <section aria-label="Order">
      <form aria-label="Choices" onChange={() => record("form change")}>
        <input
          type="checkbox"
          aria-label="A"
          v-model={agreed.value}
          onChange={() => record(`a own ${agreed.value}`)}
        />
        <input
          type="checkbox"
          aria-label="B"
          onChange={() => record("b one")}
          onChangeOnce={() => record("b once")}
        />
        <Box
          label="C"
          onPress={() => record("c own")}
          onClick={(event) => event.preventDefault()}
        />
      </form>
      <ol aria-label="Log">
        {log.value.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
