import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Memo from "./Memo.uf.tsx";

// Forwards its default slot into the memo's named `title` slot.
export default function Titled({ label }: { label: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return <Memo label={label}>{{ title: slots.default }}</Memo>;
}
