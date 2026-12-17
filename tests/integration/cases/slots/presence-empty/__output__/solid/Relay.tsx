import Memo from "./Memo";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface RelaySlots {
  children?: JSX.Element;
}

export default function Relay(
  props: { label: string } & RelaySlots & Omit<ComponentProps<typeof Memo>, "label" | "children">,
) {
  const [, others] = splitProps(props, ["label", "children"]);

  return <Memo label={props.label} {...others} children={props.children} />;
}
