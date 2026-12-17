import { defineEmits, ref } from "@uxfront/unframework";

// The bound checkbox is the root, so a consumer's `change` listener falls through to it: the write
// comes first, then the component's own listener, then the consumer's.
export default function Pledge() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const pledged = ref(false);
  return (
    <input
      type="checkbox"
      aria-label="Pledge"
      v-model={pledged.value}
      onChange={() => emit("heard", `own ${pledged.value}`)}
    />
  );
}
