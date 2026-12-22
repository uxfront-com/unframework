import NameProvider from "./NameProvider";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface ForwardingWrapperSlots {
  children?: JSX.Element;
}

export default function ForwardingWrapper(
  props: { name: string } & ForwardingWrapperSlots &
    Omit<ComponentProps<"section">, "name" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "name", "children");

  return (
    <section data-part="forwarding" {...others}>
      <NameProvider name={props.name} children={props.children} />
    </section>
  );
}
