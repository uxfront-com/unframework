import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface TripFilterModels {
  stops?: string[];
  onStopsChange?: (value: string[]) => void;
  dates?: { from: number; to: number };
  onDatesChange?: (value: { from: number; to: number }) => void;
}

export default function TripFilter(
  props: { label: string } & TripFilterModels &
    Omit<ComponentProps<"fieldset">, "label" | "stops" | "dates" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "label", "stops", "onStopsChange", "dates", "onDatesChange");

  const [localStops, setLocalStops] = createState<string[]>([]);
  const stops = () => (props.stops === undefined ? localStops() : props.stops);

  function setStops(next: string[]) {
    setLocalStops(next);
    props.onStopsChange?.(next);
  }

  const [localDates, setLocalDates] = createState<{ from: number; to: number }>({ from: 1, to: 7 });
  const dates = () => (props.dates === undefined ? localDates() : props.dates);

  function setDates(next: { from: number; to: number }) {
    setLocalDates(next);
    props.onDatesChange?.(next);
  }

  function extend() {
    setStops([...stops(), `Stop ${stops().length + 1}`]);
    setDates({ from: dates().from, to: dates().to + 1 });
  }

  return (
    <fieldset {...others}>
      <legend>{props.label}</legend>
      <p>
        {props.label}: days {dates().from} to {dates().to}, {stops().join(", ") || "direct"}
      </p>
      <button type="button" onClick={extend}>
        Extend {props.label}
      </button>
    </fieldset>
  );
}
