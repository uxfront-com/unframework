import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Panel() {
  const slots = defineSlots<{ title?(): Element; default?(): Element }>();
  return (
    <div class="panel">
      <h4>{slots.title?.() ?? "Untitled"}</h4>
      {slots.default ? <div class="body">{slots.default?.()}</div> : null}
    </div>
  );
}
