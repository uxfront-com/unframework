import { defineModel } from "@uxfront/unframework";

// A slider as its component's root, whose model is the component's own `value`.
export default function ModelFader() {
  const value = defineModel<number>("value", { default: 0 });
  return <input type="range" v-model={value.value} />;
}
