import NameProvider from "./NameProvider";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface TitledWrapperSlots {
  title?: JSX.Element;
}

export default function TitledWrapper(
  props: { name: string } & TitledWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "title">,
) {
  const others = omit(props, "name", "title");

  return <NameProvider name={props.name} {...others} title={props.title} />;
}
