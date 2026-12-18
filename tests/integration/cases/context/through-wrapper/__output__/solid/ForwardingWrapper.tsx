import NameProvider from "./NameProvider";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface ForwardingWrapperSlots {
  children?: JSX.Element;
}

export default function ForwardingWrapper(
  props: { name: string } & ForwardingWrapperSlots &
    Omit<ComponentProps<"section">, "name" | "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["name", "children"]);

  return (
    <section data-part="forwarding" {...others}>
      <NameProvider name={props.name} children={props.children} />
    </section>
  );
}
