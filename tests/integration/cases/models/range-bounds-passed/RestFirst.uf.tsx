import { defineOptions, ref } from "@uxfront/unframework";

interface RestFirstProps {
  name: string;
  start: number;
}

// The same slider, which takes what the consumer passes before its model.
export default function RestFirst({ name, start, ...rest }: RestFirstProps) {
  defineOptions({ inheritAttrs: false });
  const level = ref(start);
  return (
    <label>
      {name} <input type="range" {...rest} v-model={level.value} />
    </label>
  );
}
