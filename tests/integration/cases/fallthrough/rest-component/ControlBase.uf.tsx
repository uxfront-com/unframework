import { defineModel } from "@uxfront/unframework";

// A headless control: its root is the <input>, so what falls through to it lands there.
export default function ControlBase() {
  const checked = defineModel<boolean>("checked", { default: false });
  function toggleOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter") checked.value = !checked.value;
  }
  return <input type="checkbox" role="switch" v-model={checked.value} onKeydown={toggleOnEnter} />;
}
