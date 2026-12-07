import Toggle from "./Toggle";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export default function PrimaryToggle(
  props: { label: string } & Omit<ComponentProps<typeof Toggle>, "label" | "size"> & {
      size?: ComponentProps<typeof Toggle>["size"];
    },
) {
  const others = omit(props, "label", "class");

  return (
    <Toggle
      size="lg"
      label={props.label}
      class={props.class ? `primary ${props.class}` : "primary"}
      {...others}
    />
  );
}
