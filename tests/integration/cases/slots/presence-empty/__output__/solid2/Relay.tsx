import Memo from "./Memo";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface RelaySlots {
  children?: JSX.Element;
}

export default function Relay(
  props: { label: string } & RelaySlots & Omit<ComponentProps<typeof Memo>, "label" | "children">,
) {
  const others = omit(props, "label", "children");

  return <Memo label={props.label} {...others} children={props.children} />;
}
