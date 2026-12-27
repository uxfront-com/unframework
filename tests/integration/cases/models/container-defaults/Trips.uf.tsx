import { ref } from "@uxfront/unframework";

import TripFilter from "./TripFilter.uf.tsx";

export default function Trips() {
  const heading = ref("Trips");
  const stops = ref<string[]>(["Porto"]);
  const dates = ref<{ from: number; to: number }>({ from: 3, to: 5 });
  return (
    <section aria-label={heading.value}>
      <TripFilter label={`${heading.value} out`} />
      <TripFilter label={`${heading.value} back`} />
      <TripFilter label="Bound" v-model:stops={stops.value} v-model:dates={dates.value} />
      <output>
        Bound to day {dates.value.to}, {stops.value.join(", ")}
      </output>
      <button type="button" onClick={() => (heading.value = "Journeys")}>
        Rename
      </button>
    </section>
  );
}
