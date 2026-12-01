import { defineEmits, ref } from "@uxfront/unframework";

import Base from "./Base.uf.tsx";
import type { Tone } from "./tone";

// It sets Base's `tone` and listens to Base's `click` itself: a consumer's `tone` wins over its
// own, and a consumer's listener runs after its own.
export default function Accent({ text }: { text: string }) {
  const emit = defineEmits<{ pressed: [] }>();
  const mood = ref<Tone>("loud");
  return <Base text={text} tone={mood.value} onClick={() => emit("pressed")} />;
}
