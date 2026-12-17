import { ref } from "@uxfront/unframework";

import GuestField from "./GuestField.uf.tsx";

// A component's consumer, and a choice's own listener, write the model back to the value it had. The
// control then shows the model, not what the person entered.
export default function Meal() {
  const guest = ref("");
  const terms = ref(false);
  const dish = ref("soup");
  const seat = ref("aisle");

  return (
    <section aria-label="Meal">
      <GuestField v-model:name={guest.value} onInput={() => { guest.value = ""; }} />
      <input type="checkbox" aria-label="Terms" v-model={terms.value} onChange={() => { terms.value = false; }} />
      <input type="radio" name="dish" value="soup" aria-label="Soup" v-model={dish.value} />
      <input type="radio" name="dish" value="salad" aria-label="Salad" v-model={dish.value} onChange={() => { dish.value = "soup"; }} />
      <select aria-label="Seat" v-model={seat.value} onChange={() => { seat.value = "aisle"; }}>
        <option value="aisle">Aisle</option>
        <option value="window">Window</option>
      </select>
      <output>
        [{guest.value}] [{String(terms.value)}] [{dish.value}] [{seat.value}]
      </output>
    </section>
  );
}
