import LateInput from "./LateInput";
import { type ComponentProps, splitProps } from "solid-js";

export default function LateField(
  props: Omit<ComponentProps<typeof LateInput>, "hint" | "popovertarget"> & {
    hint?: ComponentProps<typeof LateInput>["hint"];
  },
) {
  const [, others] = splitProps(props, ["hint"]);

  return <LateInput hint={props.hint ?? "Late"} popovertarget="tips" {...others} />;
}
