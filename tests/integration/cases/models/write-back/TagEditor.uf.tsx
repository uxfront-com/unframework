import { ref } from "@uxfront/unframework";

// Each field has a `v-model` and a listener of its own that clears or corrects the model, often
// back to the value it had. The field then shows the model, not the text the person typed.
export default function TagEditor() {
  const alias = ref("");
  const seats = ref<number | string>("");
  const label = ref("");
  const code = ref("");
  const limit = ref<number | string>(1);
  const owner = ref("");
  const edits = ref(0);

  return (
    <section aria-label="Tag editor">
      <div>
        <label>
          Alias
          <input type="text" v-model_trim={alias.value} onInput={() => { alias.value = ""; }} />
        </label>
      </div>
      <div>
        <label>
          Seats
          <input type="number" v-model={seats.value} onInput={() => { if (Number(seats.value) > 10) seats.value = 10; }} />
        </label>
      </div>
      <div>
        <label>
          Label
          <input type="text" v-model_lazy={label.value} onInput={() => { edits.value = edits.value + 1; }} onChange={() => { label.value = ""; }} />
        </label>
      </div>
      <div>
        <label>
          Code
          <input type="text" v-model_lazy={code.value} onChange={() => { code.value = code.value.toUpperCase(); }} />
        </label>
      </div>
      <div>
        <label>
          Limit
          <input type="number" v-model_lazy={limit.value} onChange={() => { limit.value = Math.min(Number(limit.value), 10); }} />
        </label>
      </div>
      <div>
        <label>
          Owner
          <input type="text" v-model_lazy={owner.value} onBlur={() => { owner.value = ""; }} />
        </label>
      </div>
      <output>
        [{alias.value}] [{seats.value}] [{label.value}] [{code.value}] [{limit.value}] [{owner.value}]
      </output>
      <p>
        Edits: {edits.value}
      </p>
    </section>
  );
}
