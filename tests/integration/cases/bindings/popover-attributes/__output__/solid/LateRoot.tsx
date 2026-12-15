import Late from "./Late";
import { type ComponentProps, splitProps } from "solid-js";

export default function LateRoot(
  props: { name: string } & Omit<ComponentProps<typeof Late>, "name" | "popover">,
) {
  const [, others] = splitProps(props, ["name"]);

  return <Late name={props.name} popover="auto" {...others} />;
}
