import Leaf from "./Leaf";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface ObjectForwardSlots {
  children?: JSX.Element;
}

export default function ObjectForward(
  props: ObjectForwardSlots & Omit<ComponentProps<typeof Leaf>, "children">,
) {
  const others = omit(props, "children", "class");

  return (
    <Leaf class={props.class ? `from-forward ${props.class}` : "from-forward"} {...others}>
      {props.children}
    </Leaf>
  );
}
