import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Memo from "./Memo.uf.tsx";

// Fills the memo's default slot with its own `caption` slot.
export default function Captioned({ label }: { label: string }) {
  const slots = defineSlots<{ caption?(): Element }>();
  return <Memo label={label}>{slots.caption?.()}</Memo>;
}
