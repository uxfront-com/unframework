import Accent from "./Accent";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export default function Wrap(
  props: { text: string } & Omit<ComponentProps<typeof Accent>, "text">,
) {
  const others = omit(props, "text");

  return <Accent text={props.text} {...others} />;
}
