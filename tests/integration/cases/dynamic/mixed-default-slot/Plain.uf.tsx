import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// The default slot once, beside the items it takes as one line.
export default function Plain({ items }: { items: string[] }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <p class="plain">
      {items.join(", ")} {slots.default?.()}
    </p>
  );
}
