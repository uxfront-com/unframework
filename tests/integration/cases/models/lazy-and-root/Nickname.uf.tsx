import { defineEmits, ref } from "@uxfront/unframework";

// The bound field is the root, so a consumer's `input` listener falls through to it: the write
// comes first, then the component's own listener, then the consumer's.
export default function Nickname() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const nickname = ref("");
  return (
    <input
      type="text"
      aria-label="Nickname"
      v-model={nickname.value}
      onInput={() => emit("heard", `own ${nickname.value}`)}
    />
  );
}
