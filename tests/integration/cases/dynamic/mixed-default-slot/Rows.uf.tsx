import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// The default slot in each row of a list.
export default function Rows({ items }: { items: string[] }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <ul class="rows" aria-label="Rows">
      {items.map((item) => (
        <li key={item}>
          {item} {slots.default?.()}
        </li>
      ))}
    </ul>
  );
}
