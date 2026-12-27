import { type ComponentPropsWithRef, useLayoutEffect, useRef, useState } from "react";

export interface TripFilterModels {
  stops?: string[];
  onStopsChange?: (value: string[]) => void;
  dates?: { from: number; to: number };
  onDatesChange?: (value: { from: number; to: number }) => void;
}

export type TripFilterAttributes = Omit<
  ComponentPropsWithRef<"fieldset">,
  "label" | "stops" | "onStopsChange" | "dates" | "onDatesChange" | "children"
>;

export default function TripFilter({
  label,
  stops: stopsProp,
  onStopsChange,
  dates: datesProp,
  onDatesChange,
  className,
  style,
  ...attributes
}: { label: string } & TripFilterModels & TripFilterAttributes) {
  const [localStops, setLocalStops] = useState<{ value: string[] }>({ value: [] });
  const stops = stopsProp === undefined ? localStops.value : stopsProp;
  const stopsRef = useRef(stops);

  useLayoutEffect(() => {
    stopsRef.current = stops;
  });

  const [localDates, setLocalDates] = useState<{ value: { from: number; to: number } }>({
    value: { from: 1, to: 7 },
  });
  const dates = datesProp === undefined ? localDates.value : datesProp;
  const datesRef = useRef(dates);

  useLayoutEffect(() => {
    datesRef.current = dates;
  });

  function extend() {
    stopsRef.current = [...stopsRef.current, `Stop ${stopsRef.current.length + 1}`];
    setLocalStops({ value: stopsRef.current });
    onStopsChange?.(stopsRef.current);
    datesRef.current = { from: datesRef.current.from, to: datesRef.current.to + 1 };
    setLocalDates({ value: datesRef.current });
    onDatesChange?.(datesRef.current);
  }

  return (
    <fieldset className={className} style={style} {...attributes}>
      <legend>{label}</legend>
      <p>
        {label}: days {dates.from} to {dates.to}, {stops.join(", ") || "direct"}
      </p>
      <button type="button" onClick={extend}>
        Extend {label}
      </button>
    </fieldset>
  );
}
