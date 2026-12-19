import NameWrapper from "./NameWrapper";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface OuterWrapperSlots {
  children?: JSX.Element;
}

export default function OuterWrapper(
  props: { name: string } & OuterWrapperSlots &
    Omit<ComponentProps<typeof NameWrapper>, "name" | "children">,
) {
  const others = omit(props, "name", "children");

  return (
    <NameWrapper name={props.name} {...others}>
      <div data-part="outer">{props.children}</div>
    </NameWrapper>
  );
}
