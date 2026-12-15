import { defineEmits, ref } from "@uxfront/unframework";

// As `Pledge`, with a listener that awaits: the consumer's doesn't wait for it.
export default function Reminder() {
  const emit = defineEmits<{ heard: [line: string] }>();
  const reminded = ref(false);
  return (
    <input
      type="checkbox"
      aria-label="Remind me"
      v-model={reminded.value}
      onChange={async () => {
        emit("heard", `remind ${reminded.value}`);
        await Promise.resolve();
      }}
    />
  );
}
