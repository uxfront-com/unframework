import { defineModel } from "@uxfront/unframework";

// A headless control: its root is the bound checkbox, so what falls through to it lands there.
export default function CheckControl() {
  const checked = defineModel<boolean>("checked", { default: false });
  return <input type="checkbox" v-model={checked.value} />;
}
