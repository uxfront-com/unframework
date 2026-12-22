import { defineEmits } from "@uxfront/unframework";

// A checkbox as the root, with its own `click` listener, which runs before a consumer's.
export default function Box({ label }: { label: string }) {
  const emit = defineEmits<{ press: [] }>();
  return <input type="checkbox" aria-label={label} onClick={() => emit("press")} />;
}
