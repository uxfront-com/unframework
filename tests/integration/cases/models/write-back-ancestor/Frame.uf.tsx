import { defineEmits, defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// A wrapper that tells its consumer of an edit inside it through an event of its own.
export default function Frame() {
  const emit = defineEmits<{ edited: [] }>();
  const slots = defineSlots<{ default?(): Element }>();
  return <div onInput={() => emit("edited")}>{slots.default?.()}</div>;
}
