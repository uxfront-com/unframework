import { defineEmits, defineModel } from "@uxfront/unframework";

import type { Tone } from "./tone";

export default function Base({ text, tone = "plain" }: { text: string; tone?: Tone }) {
  const emit = defineEmits<{ click: [count: number] }>();
  const value = defineModel<string>("value", { default: "idle" });
  function press() {
    value.value = "pressed";
    emit("click", 42);
  }
  return (
    <button type="button" class="base own" data-tone={tone} onClick={press}>
      {text}: {value.value}
    </button>
  );
}
