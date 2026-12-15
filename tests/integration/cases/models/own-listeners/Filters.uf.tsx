import { defineEmits, ref } from "@uxfront/unframework";

// Controls with two listeners of their `v-model`'s event, or with one that runs once.
export default function Filters() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const muted = ref(false);
  const query = ref("");
  const alias = ref("");
  return (
    <fieldset>
      <legend>Filters</legend>
      <label>
        <input
          type="checkbox"
          v-model={muted.value}
          onChange={() => emit("heard", `muted ${muted.value}`)}
          onChangeOnce={() => emit("heard", `first muted ${muted.value}`)}
        />
        Muted
      </label>
      <label>
        Query
        <input
          type="text"
          onInputOnce={() => emit("heard", `first query ${query.value}`)}
          v-model={query.value}
          onInput={() => emit("heard", `query ${query.value}`)}
        />
      </label>
      <label>
        Alias
        <input
          type="text"
          v-model_trim={alias.value}
          onInputOnce={() => emit("heard", `first alias ${alias.value}`)}
        />
      </label>
      <p>
        {String(muted.value)}, {query.value}, {alias.value}
      </p>
    </fieldset>
  );
}
