import { ref } from "@uxfront/unframework";

import Frame from "./Frame.uf.tsx";
import PhoneField from "./PhoneField.uf.tsx";

// A listener on an element around each control writes the model back to the value it had, or leaves
// it alone. The control then shows the model, and keeps the typing that nothing corrects.
export default function Order() {
  const note = ref("");
  const remark = ref("");
  const gift = ref(false);
  const size = ref("small");
  const floor = ref<number | string>("");
  const tag = ref("");
  const phone = ref("");

  return (
    <section aria-label="Order">
      <div onInput={() => { note.value = ""; }}>
        <input type="text" aria-label="Note" v-model={note.value} />
      </div>
      <Frame onEdited={() => { remark.value = ""; }}>
        <input type="text" aria-label="Remark" v-model={remark.value} />
      </Frame>
      <div onChange={() => { gift.value = false; }}>
        <input type="checkbox" aria-label="Gift" v-model={gift.value} />
      </div>
      <div onChange={() => { size.value = "small"; }}>
        <select aria-label="Size" v-model={size.value}>
          <option value="small">Small</option>
          <option value="large">Large</option>
        </select>
      </div>
      <div onInput={() => { if (Number(floor.value) > 10) { floor.value = 10; } }}>
        <input type="number" aria-label="Floor" v-model={floor.value} />
      </div>
      <div onInput={() => { if (tag.value === "none") { tag.value = ""; } }}>
        <input type="text" aria-label="Tag" v-model_trim={tag.value} />
      </div>
      <div onInput={() => { phone.value = ""; }}>
        <PhoneField v-model:number={phone.value} />
      </div>
      <output>
        [{note.value}] [{remark.value}] [{String(gift.value)}] [{size.value}] [{phone.value}]
      </output>
    </section>
  );
}
