import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function QuietLink({ label, href }: { label: string; href: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <a class="page quiet" href={href}>
      {label}
      {slots.default?.()}
    </a>
  );
}
