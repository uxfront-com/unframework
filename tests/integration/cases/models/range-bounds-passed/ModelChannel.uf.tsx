import { defineModel, defineOptions } from "@uxfront/unframework";

interface ModelChannelProps {
  name: string;
}

// A slider inside the root, whose model is the component's own `value`.
export default function ModelChannel({ name, ...rest }: ModelChannelProps) {
  defineOptions({ inheritAttrs: false });
  const value = defineModel<number>("value", { default: 0 });
  return (
    <label>
      {name} <input type="range" v-model={value.value} {...rest} />
    </label>
  );
}
