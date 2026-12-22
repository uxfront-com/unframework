import { defineModel } from "@uxfront/unframework";

// A text field as a component: what its consumer listens to falls through to the field.
export default function GuestField() {
  const name = defineModel<string>("name", { default: "" });
  return <input type="text" aria-label="Guest" v-model={name.value} />;
}
