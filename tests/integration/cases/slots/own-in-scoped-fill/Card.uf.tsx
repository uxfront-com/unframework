import { defineSlots } from "@uxfront/unframework";
import type { Element } from "@uxfront/unframework";

import Caption from "./Caption.uf.tsx";

// The card's own default and `hint` slots, rendered inside its child's fills of the slots of the
// same names, with fallbacks that read the fills' props.
export default function Card({ label }: { label: string }) {
  const slots = defineSlots<{ default?(): Element; hint?(): Element }>();
  return (
    <Caption text={label}>
      {{
        default: ({ text }) => <b>{slots.default?.() ?? text}</b>,
        hint: ({ text }) => <i>{slots.hint?.() ?? text.toLowerCase()}</i>,
      }}
    </Caption>
  );
}
