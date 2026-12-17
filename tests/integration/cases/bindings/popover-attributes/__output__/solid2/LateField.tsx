import LateInput from "./LateInput";
import type { ComponentProps } from "@solidjs/web";

export default function LateField(
  props: Omit<ComponentProps<typeof LateInput>, "hint" | "popovertarget"> & {
    hint?: ComponentProps<typeof LateInput>["hint"];
  },
) {
  return <LateInput hint="Late" popovertarget="tips" {...props} />;
}
