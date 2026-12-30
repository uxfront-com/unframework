import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

export default function PageLink({ label, href }: { label: string; href: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return (
    <a class="page" href={href}>
      {label}
      {slots.default?.()}
    </a>
  );
}
