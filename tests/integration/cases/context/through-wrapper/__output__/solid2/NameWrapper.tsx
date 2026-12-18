import NameProvider from "./NameProvider";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface NameWrapperSlots {
  children?: JSX.Element;
}

export default function NameWrapper(
  props: { name: string } & NameWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "children">,
) {
  const others = omit(props, "name", "children");

  return (
    <NameProvider name={props.name} {...others}>
      {props.children}
    </NameProvider>
  );
}
