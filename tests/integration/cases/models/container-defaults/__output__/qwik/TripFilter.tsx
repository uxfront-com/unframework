import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export interface TripFilterModels {
  stops?: string[];
  onStopsChange$?: QRL<(stops: string[]) => void>;
  dates?: { from: number; to: number };
  onDatesChange$?: QRL<(dates: { from: number; to: number }) => void>;
}

export default component$<
  { label: string } & TripFilterModels &
    Omit<
      PropsOf<"fieldset">,
      "label" | "stops" | "onStopsChange$" | "dates" | "onDatesChange$" | "class" | "style"
    > & { class?: ClassList; style?: CSSProperties }
>(
  ({
    label,
    stops: stopsProp,
    onStopsChange$,
    dates: datesProp,
    onDatesChange$,
    class: className,
    style,
    ...attributes
  }) => {
    const stopsLocal = useSignal<string[]>([]);
    const stops = useComputed$(() => (stopsProp === undefined ? stopsLocal.value : stopsProp));

    const setStops = $(async (next: string[]) => {
      if (stopsProp === undefined) stopsLocal.value = next;
      await onStopsChange$?.(next);
    });

    const datesLocal = useSignal<{ from: number; to: number }>({ from: 1, to: 7 });
    const dates = useComputed$(() => (datesProp === undefined ? datesLocal.value : datesProp));

    const setDates = $(async (next: { from: number; to: number }) => {
      if (datesProp === undefined) datesLocal.value = next;
      await onDatesChange$?.(next);
    });

    const extend = $(async () => {
      await setStops([...stops.value, `Stop ${stops.value.length + 1}`]);
      await setDates({ from: dates.value.from, to: dates.value.to + 1 });
    });

    return (
      <fieldset class={className} style={style} {...attributes}>
        <legend>{label}</legend>
        <p>
          {label}: days {dates.value.from} to {dates.value.to}, {stops.value.join(", ") || "direct"}
        </p>
        <button type="button" onClick$={extend}>
          Extend {label}
        </button>
      </fieldset>
    );
  },
);
