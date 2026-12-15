import Late from "./Late";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export default function LateRoot(
  props: { name: string } & Omit<ComponentProps<typeof Late>, "name" | "popover">,
) {
  const others = omit(props, "name");

  return <Late name={props.name} popover="auto" {...others} />;
}
