import { ref } from "@uxfront/unframework";

import Plain from "./Plain.uf.tsx";
import Rows from "./Rows.uf.tsx";

export default function Switcher() {
  const wide = ref(false);
  return (
    <section aria-label="Switcher">
      <component is={wide.value ? Rows : Plain} items={["one", "two"]}>
        <em>fill</em>
      </component>
      <button type="button" onClick={() => (wide.value = !wide.value)}>
        Switch
      </button>
    </section>
  );
}
