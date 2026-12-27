import TripFilter from "./TripFilter";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const heading = useSignal("Trips");
  const stops = useSignal<string[]>(["Porto"]);
  const dates = useSignal<{ from: number; to: number }>({ from: 3, to: 5 });

  return (
    <section aria-label={heading.value} class={className} style={style} {...attributes}>
      <TripFilter label={`${heading.value} out`} />
      <TripFilter label={`${heading.value} back`} />
      <TripFilter
        label="Bound"
        stops={stops.value}
        onStopsChange$={(value) => (stops.value = value)}
        dates={dates.value}
        onDatesChange$={(value) => (dates.value = value)}
      />
      <output>
        Bound to day {dates.value.to}, {stops.value.join(", ")}
      </output>
      <button type="button" onClick$={() => (heading.value = "Journeys")}>
        Rename
      </button>
    </section>
  );
});
