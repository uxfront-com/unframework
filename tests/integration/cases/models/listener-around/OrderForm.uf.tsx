import { ref } from "@uxfront/unframework";

// Each field sits in an element whose listener reads the field's model, then writes it back.
export default function OrderForm() {
  const plain = ref("");
  const trimmed = ref("");
  const number = ref<string | number>("");
  const notes = ref("");
  const lazy = ref("");
  const size = ref("a");
  const agreed = ref(false);
  const log = ref<string[]>([]);

  function record(line: string) {
    log.value = [...log.value, line];
  }

  return (
    <section aria-label="Order">
      <div onInput={() => { record(`plain ${plain.value}`); plain.value = ""; }}>
        <input type="text" aria-label="Plain" v-model={plain.value} />
      </div>
      <div onInput={() => { record(`trimmed ${trimmed.value}`); trimmed.value = ""; }}>
        <input type="text" aria-label="Trimmed" v-model_trim={trimmed.value} />
      </div>
      <div onInput={() => { record(`number ${number.value}`); number.value = ""; }}>
        <input type="text" aria-label="Number" v-model_number={number.value} />
      </div>
      <div onInput={() => { record(`notes ${notes.value}`); notes.value = ""; }}>
        <textarea aria-label="Notes" v-model={notes.value} />
      </div>
      <div onChange={() => { record(`lazy ${lazy.value}`); lazy.value = ""; }}>
        <input type="text" aria-label="Lazy" v-model_lazy={lazy.value} />
      </div>
      <div onChange={() => { record(`size ${size.value}`); size.value = "a"; }}>
        <select aria-label="Size" v-model={size.value}>
          <option value="a">a</option>
          <option value="b">b</option>
        </select>
      </div>
      <div onChange={() => { record(`agreed ${agreed.value}`); agreed.value = false; }}>
        <input type="checkbox" aria-label="Agreed" v-model={agreed.value} />
      </div>
      <output>[{plain.value}] [{trimmed.value}] [{number.value}] [{notes.value}] [{lazy.value}] [{size.value}] [{agreed.value ? "yes" : "no"}]</output>
      <ol aria-label="Log">
        {log.value.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}
