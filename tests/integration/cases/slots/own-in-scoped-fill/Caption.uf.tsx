import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

// A scoped default slot and a scoped named one, each passed the caption's text.
export default function Caption({ text }: { text: string }) {
  const slots = defineSlots<{
    default?(props: { text: string }): Element;
    hint?(props: { text: string }): Element;
  }>();
  return (
    <p class="caption">
      <span class="caption-text">{slots.default?.({ text })}</span>{" "}
      <small>{slots.hint?.({ text })}</small>
    </p>
  );
}
