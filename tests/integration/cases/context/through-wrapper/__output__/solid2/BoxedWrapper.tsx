import NameProvider from "./NameProvider";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface BoxedWrapperSlots {
  children?: JSX.Element;
}

export default function BoxedWrapper(
  props: { name: string } & BoxedWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "children">,
) {
  const others = omit(props, "name", "children");

  return (
    <NameProvider name={props.name} {...others}>
      <div data-part="box">{props.children}</div>
    </NameProvider>
  );
}
