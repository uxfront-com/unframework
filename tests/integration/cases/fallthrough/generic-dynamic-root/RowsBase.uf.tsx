import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// A generic component whose root is a `<component is>` over two tags. It declares no `id`, ARIA or
// `data-*` and exposes nothing, so a consumer's fall through to whichever tag renders (ADR-0122).
export default function RowsBase<Row>({ rows, ordered }: { rows: Row[]; ordered?: boolean }) {
  const slots = defineSlots<{ row?(props: { row: Row }): Element }>();
  return (
    <component is={ordered ? "ol" : "ul"} class="rows-base">
      {rows.map((row, index) => (
        <li key={index}>{slots.row?.({ row })}</li>
      ))}
    </component>
  );
}
