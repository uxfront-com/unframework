import NameProvider from "./NameProvider";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface ForwardingWrapperSlots {
  children?: JSX.Element;
}

export default function ForwardingWrapper(
  props: { name: string } & ForwardingWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "children">,
) {
  const others = omit(props, "name", "children");

  return <NameProvider name={props.name} {...others} children={props.children} />;
}
