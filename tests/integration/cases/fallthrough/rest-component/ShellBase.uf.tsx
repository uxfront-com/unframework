import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// A headless shell: a <label> around its one default slot, rendered once.
export default function ShellBase() {
  const slots = defineSlots<{ default?(): Element }>();
  return <label class="shell">{slots.default?.()}</label>;
}
