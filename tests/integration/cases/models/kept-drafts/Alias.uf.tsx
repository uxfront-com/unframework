import { defineModel } from "@uxfront/unframework";

// A lazy field as the root, which takes the attribute and the listener its consumer passes.
export default function Alias() {
  const value = defineModel<string>("value", { default: "" });
  return <input type="text" v-model_lazy={value.value} />;
}
