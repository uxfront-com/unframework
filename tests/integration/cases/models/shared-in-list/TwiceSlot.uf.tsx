import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// The default slot in two places at once.
export default function TwiceSlot({ label }: { label: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <div>
      <div role="group" aria-label={`${label} first`}>
        {slots.default?.()}
      </div>
      <div role="group" aria-label={`${label} second`}>
        {slots.default?.()}
      </div>
    </div>
  );
}
