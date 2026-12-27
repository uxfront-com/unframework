import TripFilter from "./TripFilter";
import { createState } from "./_unframework/createState";
import { enumeratedValue } from "./_unframework/enumeratedValue";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Trips(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [heading, setHeading] = createState("Trips");
  const [stops, setStops] = createState<string[]>(["Porto"]);
  const [dates, setDates] = createState<{ from: number; to: number }>({ from: 3, to: 5 });

  return (
    <section aria-label={enumeratedValue(heading())} {...props}>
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
