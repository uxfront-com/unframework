import NameProvider from "./NameProvider";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface TitledWrapperSlots {
  title?: JSX.Element;
}

export default function TitledWrapper(
  props: { name: string } & TitledWrapperSlots &
    Omit<ComponentProps<typeof NameProvider>, "name" | "title">,
) {
  const [, others] = splitProps(props, ["name", "title"]);

  return <NameProvider name={props.name} {...others} title={props.title} />;
}
