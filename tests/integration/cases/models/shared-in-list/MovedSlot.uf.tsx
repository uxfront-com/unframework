import { defineSlots, ref } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// The default slot in one of two places, under a condition each, so it may repeat.
export default function MovedSlot({ label }: { label: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  const moved = ref(false);
  return (
    <div>
      {!moved.value && (
        <div role="group" aria-label={`${label} top`}>
          {slots.default?.()}
        </div>
      )}
      <button type="button" onClick={() => (moved.value = !moved.value)}>
        Move {label}
      </button>
      {moved.value && (
        <div role="group" aria-label={`${label} bottom`}>
          {slots.default?.()}
        </div>
      )}
    </div>
  );
}
