import Memo from "./Memo";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface TitledSlots {
  children?: JSX.Element;
}

export default function Titled(
  props: { label: string } & TitledSlots &
    Omit<ComponentProps<typeof Memo>, "label" | "children" | "title">,
) {
  const others = omit(props, "label", "children");

  return <Memo label={props.label} {...others} title={props.children} />;
}
