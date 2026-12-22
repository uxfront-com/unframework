import { defineModel } from "@uxfront/unframework";

// A number field at the root of a component, bound to the component's own model.
export default function Offset() {
  const offset = defineModel<number | string>("offset", { default: 0 });
  return <input type="number" aria-label="Offset" v-model={offset.value} />;
}
