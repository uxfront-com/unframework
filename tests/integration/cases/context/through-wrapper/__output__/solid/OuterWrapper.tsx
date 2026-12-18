import NameWrapper from "./NameWrapper";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface OuterWrapperSlots {
  children?: JSX.Element;
}

export default function OuterWrapper(
  props: { name: string } & OuterWrapperSlots &
    Omit<ComponentProps<typeof NameWrapper>, "name" | "children">,
) {
  const [, others] = splitProps(props, ["name", "children"]);

  return (
    <NameWrapper name={props.name} {...others}>
      <div data-part="outer">{props.children}</div>
    </NameWrapper>
  );
}
