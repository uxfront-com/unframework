import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Listing({ label }: { label: string }) {
  const slots = defineSlots<{ empty?(): Element }>();
  return (
    <section class="listing" aria-label={label}>
      {slots.empty?.()}
    </section>
  );
}
