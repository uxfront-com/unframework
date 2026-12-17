import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// The default slot in each row of a list of one, so it may repeat and has one copy on the page.
export default function OneRowSlot({ label }: { label: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  const rows = ["only"];
  return (
    <div>
      {rows.map((row) => (
        <div key={row} role="group" aria-label={`${label} ${row}`}>
          {slots.default?.()}
        </div>
      ))}
    </div>
  );
}
