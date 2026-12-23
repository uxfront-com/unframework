import { ref } from "@uxfront/unframework";

import Alias from "./Alias.uf.tsx";

// Each field's text isn't its model's yet, while another attribute of the field changes at each key.
export default function Booking() {
  const keys = ref(0);
  const city = ref("");
  const notes = ref("");
  const guest = ref("");
  const nights = ref<number | string>(0);
  const alias = ref("");
  const team = ref("Core");
  return (
    <form aria-label="Booking">
      <label>
        City{" "}
        <input
          type="text"
          v-model_lazy={city.value}
          data-keys={keys.value}
          onKeyup={() => (keys.value += 1)}
        />
      </label>
      <label>
        Notes{" "}
        <textarea
          v-model_lazy={notes.value}
          data-keys={keys.value}
          onKeyup={() => (keys.value += 1)}
        />
      </label>
      <label>
        Guest{" "}
        <input
          type="text"
          v-model_trim={guest.value}
          data-keys={keys.value}
          onKeyup={() => (keys.value += 1)}
        />
      </label>
      <label>
        Nights{" "}
        <input
          type="text"
          v-model_number={nights.value}
          data-keys={keys.value}
          onKeyup={() => (keys.value += 1)}
        />
      </label>
      <Alias
        aria-label="Alias"
        v-model:value={alias.value}
        data-keys={keys.value}
        onKeyup={() => (keys.value += 1)}
      />
      <Alias aria-label="Team" v-model:value={team.value} data-keys={keys.value} />
      <button
        type="button"
        onClick={() => {
          city.value = "Porto";
          alias.value = "Ada";
        }}
      >
        Suggest
      </button>
      <output>
        [{city.value}] [{notes.value}] [{guest.value}] [{nights.value}] [{alias.value}] {keys.value}
      </output>
    </form>
  );
}
