import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Card() {
  const slots = defineSlots<{ title?(): Element; default?(): Element }>();
  return (
    <div class="card">
      <h3>{slots.title?.() ?? "Untitled"}</h3>
      {slots.default?.() ?? "No body"}
    </div>
  );
}
