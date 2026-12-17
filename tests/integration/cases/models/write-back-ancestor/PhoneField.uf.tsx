import { defineModel } from "@uxfront/unframework";

// A text field as a component, whose consumer listens on an element around it.
export default function PhoneField() {
  const number = defineModel<string>("number", { default: "" });
  return <input type="text" aria-label="Phone" v-model={number.value} />;
}
