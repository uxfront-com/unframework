import { defineEmits } from "@uxfront/unframework";

// A radio as the root, with its own `change` listener, which runs before a consumer's.
export default function Choice({ value }: { value: string }) {
  const emit = defineEmits<{ pick: [value: string] }>();
  return (
    <input
      type="radio"
      name="size"
      value={value}
      aria-label={value}
      onChange={() => emit("pick", value)}
    />
  );
}
