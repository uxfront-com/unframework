import NameProvider from "./NameProvider";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface BoxedWrapperSlots {
  children?: JSX.Element;
}

export default function BoxedWrapper(
  props: { name: string } & BoxedWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "children">,
) {
  const [, others] = splitProps(props, ["name", "children"]);

  return (
    <NameProvider name={props.name} {...others}>
      <div data-part="box">{props.children}</div>
    </NameProvider>
  );
}
