import TripFilter from "./TripFilter";
import { type ComponentProps, type JSX, createSignal } from "solid-js";

export default function Trips(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [heading, setHeading] = createSignal("Trips");
  const [stops, setStops] = createSignal<string[]>(["Porto"]);
  const [dates, setDates] = createSignal<{ from: number; to: number }>({ from: 3, to: 5 });

  return (
    <section aria-label={heading()} {...props}>
      <TripFilter label={`${heading()} out`} />
      <TripFilter label={`${heading()} back`} />
      <TripFilter
        label="Bound"
        stops={stops()}
        onStopsChange={setStops}
        dates={dates()}
        onDatesChange={setDates}
      />
      <output>
        Bound to day {dates().to}, {stops().join(", ")}
      </output>
      <button type="button" onClick={() => setHeading("Journeys")}>
        Rename
      </button>
    </section>
  );
}
