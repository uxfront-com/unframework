import { ref } from "@uxfront/unframework";

interface LazyFaderProps {
  start: number;
}

// The same slider with a lazy model.
export default function LazyFader({ start }: LazyFaderProps) {
  const level = ref(start);
  return <input type="range" v-model_lazy={level.value} />;
}
