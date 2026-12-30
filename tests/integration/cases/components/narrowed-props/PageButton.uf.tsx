import { defineEmits, defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function PageButton({ label }: { label: string }) {
  const emit = defineEmits<{ pick: [] }>();
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <button type="button" class="page" onClick={() => emit("pick")}>
      {label}
      {slots.default?.()}
    </button>
  );
}
