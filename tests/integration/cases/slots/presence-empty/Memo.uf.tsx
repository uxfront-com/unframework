import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function Memo({ label }: { label: string }) {
  const slots = defineSlots<{ title?(): Element; default?(): Element }>();
  return (
    <section class="memo" aria-label={label}>
      {slots.title ? <header class="title">{slots.title?.()}</header> : null}
      {slots.default ? <div class="body">{slots.default?.()}</div> : <p>Empty memo</p>}
    </section>
  );
}
