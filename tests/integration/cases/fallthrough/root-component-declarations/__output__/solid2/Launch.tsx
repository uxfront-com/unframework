import Primary from "./Primary";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export default function Launch(
  props: { text: string } & Omit<ComponentProps<typeof Primary>, "text">,
) {
  const others = omit(props, "text");

  return <Primary text={props.text} {...others} />;
}
