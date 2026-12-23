import { ref } from "@uxfront/unframework";

interface FaderProps {
  start: number;
}

// A slider as its component's root, which binds no bound of its own: its consumer passes them.
export default function Fader({ start }: FaderProps) {
  const level = ref(start);
  return <input type="range" v-model={level.value} />;
}
