import Toggle from "./Toggle";
import { type ComponentProps, splitProps } from "solid-js";

export default function PrimaryToggle(
  props: { label: string } & Omit<ComponentProps<typeof Toggle>, "label" | "size"> & {
      size?: ComponentProps<typeof Toggle>["size"];
    },
) {
  const [, others] = splitProps(props, ["label", "class", "size"]);

  return (
    <Toggle
      size={props.size ?? "lg"}
      label={props.label}
      class={props.class ? `primary ${props.class}` : "primary"}
      {...others}
    />
  );
}
