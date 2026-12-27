import TripFilter from "./TripFilter";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type TripsAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Trips({ className, style, ...attributes }: TripsAttributes) {
  const [heading, setHeading] = useState("Trips");
  const headingRef = useRef(heading);
  const [stops, setStops] = useState<string[]>(["Porto"]);
  const [dates, setDates] = useState<{ from: number; to: number }>({ from: 3, to: 5 });

  return (
    <section aria-label={heading} className={className} style={style} {...attributes}>
      <TripFilter label={`${heading} out`} />
      <TripFilter label={`${heading} back`} />
      <TripFilter
        label="Bound"
        stops={stops}
        onStopsChange={setStops}
        dates={dates}
        onDatesChange={setDates}
      />
      <output>
        Bound to day {dates.to}, {stops.join(", ")}
      </output>
      <button
        type="button"
        onClick={() => {
          headingRef.current = "Journeys";
          setHeading(headingRef.current);
        }}
      >
        Rename
      </button>
    </section>
  );
}
