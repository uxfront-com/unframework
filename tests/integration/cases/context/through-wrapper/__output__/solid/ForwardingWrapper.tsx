import NameProvider from "./NameProvider";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface ForwardingWrapperSlots {
  children?: JSX.Element;
}

export default function ForwardingWrapper(
  props: { name: string } & ForwardingWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "children">,
) {
  const [, others] = splitProps(props, ["name", "children"]);

  return <NameProvider name={props.name} {...others} children={props.children} />;
}
