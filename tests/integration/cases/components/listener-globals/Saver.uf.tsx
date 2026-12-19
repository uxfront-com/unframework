import { defineEmits } from "@uxfront/unframework";

// Declares one event, `save`, which its own click emits with its label.
export default function Saver({ label }: { label: string }) {
  const emit = defineEmits<{ save: [label: string] }>();
  return (
    <button type="button" onClick={() => emit("save", label)}>
      {label}
    </button>
  );
}
