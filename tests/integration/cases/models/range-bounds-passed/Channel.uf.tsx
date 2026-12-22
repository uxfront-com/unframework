import { defineOptions, ref } from "@uxfront/unframework";

interface ChannelProps {
  name: string;
  start: number;
}

// A slider inside the root, which takes what the consumer passes after its model.
export default function Channel({ name, start, ...rest }: ChannelProps) {
  defineOptions({ inheritAttrs: false });
  const level = ref(start);
  return (
    <label>
      {name} <input type="range" v-model={level.value} {...rest} />
    </label>
  );
}
