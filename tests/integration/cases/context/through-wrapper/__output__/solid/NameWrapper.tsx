import NameProvider from "./NameProvider";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface NameWrapperSlots {
  children?: JSX.Element;
}

export default function NameWrapper(
  props: { name: string } & NameWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "children">,
) {
  const [, others] = splitProps(props, ["name", "children"]);

  return (
    <NameProvider name={props.name} {...others}>
      {props.children}
    </NameProvider>
  );
}
