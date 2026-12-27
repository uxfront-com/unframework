import { defineModel } from "@uxfront/unframework";

export default function TripFilter({ label }: { label: string }) {
  const stops = defineModel<string[]>("stops", { default: [] });
  const dates = defineModel<{ from: number; to: number }>("dates", { default: { from: 1, to: 7 } });
  function extend() {
    stops.value = [...stops.value, `Stop ${stops.value.length + 1}`];
    dates.value = { from: dates.value.from, to: dates.value.to + 1 };
  }
  return (
    <fieldset>
      <legend>{label}</legend>
      <p>
        {label}: days {dates.value.from} to {dates.value.to}, {stops.value.join(", ") || "direct"}
      </p>
      <button type="button" onClick={extend}>
        Extend {label}
      </button>
    </fieldset>
  );
}
