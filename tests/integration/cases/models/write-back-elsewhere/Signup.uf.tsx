import { onMounted, onUnmounted, ref } from "@uxfront/unframework";

import { useRefusal } from "./useRefusal.uf.ts";

// Each field's model is written back to the value it had by code that isn't around the field: a
// callback a composable's watcher calls, a listener on the document, and the next field's focus. A
// list does it in its own click, which the browser fires right after the list's change.
export default function Signup() {
  const promo = ref("");
  const alias = ref("");
  const street = ref("");
  const city = ref("");
  const topics = ref<string[]>(["news"]);

  const { refusals } = useRefusal(() => promo.value, (typed) => { if (typed !== "SPRING") { promo.value = ""; } });

  function refuseAlias() {
    alias.value = "";
  }
  onMounted(() => {
    document.addEventListener("input", refuseAlias);
  });
  onUnmounted(() => {
    document.removeEventListener("input", refuseAlias);
  });

  return (
    <section aria-label="Signup">
      <input type="text" aria-label="Promo" v-model={promo.value} />
      <input type="text" aria-label="Alias" v-model={alias.value} />
      <input type="text" aria-label="Street" v-model_lazy={street.value} />
      <input type="text" aria-label="City" v-model={city.value} onFocus={() => { street.value = ""; }} />
      <select multiple aria-label="Topics" v-model={topics.value} onClick={() => { topics.value = ["news"]; }}>
        <option value="news">News</option>
        <option value="offers">Offers</option>
      </select>
      <output>
        [{promo.value}] [{alias.value}] [{street.value}] [{city.value}] [{topics.value.join(", ")}]
      </output>
      <p>Refusals: {refusals.value}</p>
    </section>
  );
}
