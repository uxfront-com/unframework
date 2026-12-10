import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Memo from "./Memo.uf.tsx";

// Forwards its default slot into the memo's, which tests it.
export default function Relay({ label }: { label: string }) {
  const slots = defineSlots<{ default?(): Element }>();
  return <Memo label={label}>{slots.default?.()}</Memo>;
}
