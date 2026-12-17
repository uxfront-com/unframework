import { ref, watch } from "@uxfront/unframework";

// Each control's model is written back to the value it had by a watcher, or by a listener that waits
// first. The control then shows the model, and keeps the typing that nothing corrects.
export default function Booking() {
  const note = ref("");
  const voucher = ref("");
  const comment = ref("");
  const code = ref("");
  const seat = ref("aisle");
  const extras = ref<string[]>(["tea"]);
  const floor = ref<number | string>("");
  const tag = ref("");

  watch(note, () => { note.value = ""; });
  watch(comment, () => { comment.value = ""; });
  watch(code, () => { code.value = ""; });
  watch(seat, () => { seat.value = "aisle"; });
  watch(extras, () => { if (extras.value.length !== 1) { extras.value = ["tea"]; } });
  watch(floor, () => { if (Number(floor.value) > 10) { floor.value = 10; } });
  watch(tag, () => { if (tag.value === "none") { tag.value = ""; } });

  async function refuseVoucher() {
    await Promise.resolve();
    voucher.value = "";
  }

  return (
    <section aria-label="Booking">
      <input type="text" aria-label="Note" v-model={note.value} />
      <input type="text" aria-label="Voucher" v-model={voucher.value} onInput={refuseVoucher} />
      <textarea aria-label="Comment" v-model={comment.value} />
      <input type="text" aria-label="Code" v-model_lazy={code.value} />
      <select aria-label="Seat" v-model={seat.value}>
        <option value="aisle">Aisle</option>
        <option value="window">Window</option>
      </select>
      <input type="checkbox" value="tea" aria-label="Tea" v-model={extras.value} />
      <input type="checkbox" value="cake" aria-label="Cake" v-model={extras.value} />
      <input type="number" aria-label="Floor" v-model={floor.value} />
      <input type="text" aria-label="Tag" v-model_trim={tag.value} />
      <output>
        [{note.value}] [{voucher.value}] [{comment.value}] [{code.value}] [{seat.value}] [{extras.value.join()}]
      </output>
    </section>
  );
}
