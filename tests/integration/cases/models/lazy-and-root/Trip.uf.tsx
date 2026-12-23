import { ref } from "@uxfront/unframework";

import Handle from "./Handle.uf.tsx";
import Nickname from "./Nickname.uf.tsx";
import Town from "./Town.uf.tsx";

// Each lazy field has a `change` listener of its own, and two components have a bound field for
// their root. The write comes first, so every listener reads the new value.
export default function Trip() {
  const city = ref("");
  const code = ref("");
  const about = ref("");
  const seats = ref<number | string>(1);
  const town = ref("");
  const handle = ref("");
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  return (
    <section aria-label="Trip">
      <label>
        City
        <input
          type="text"
          v-model_lazy={city.value}
          onChange={() => record(`city ${city.value}`)}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          v-model_lazy={code.value}
          onChange={() => {
            code.value = code.value.toUpperCase();
          }}
        />
      </label>
      <label>
        About
        <textarea
          v-model_lazy={about.value}
          onChangeOnce={() => record(`first about ${about.value}`)}
          onChange={() => record(`about ${about.value}`)}
        />
      </label>
      <label>
        Seats
        <input
          type="number"
          v-model_lazy={seats.value}
          onChange={() => record(`seats ${Number(seats.value) + 1}`)}
        />
      </label>
      <Town v-model:town={town.value} onHeard={record} />
      <Nickname onHeard={record} onInput={() => record("consumer")} />
      <Handle v-model:handle={handle.value} onInput={() => record(`handle ${handle.value}`)} />
      <output>
        {city.value}, {code.value}, {about.value}, {seats.value}, {town.value}, {handle.value}
      </output>
      <ol aria-label="Log">
        {log.value.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}
