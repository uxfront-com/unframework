import Memo from "./Memo";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface TitledSlots {
  children?: JSX.Element;
}

export default function Titled(
  props: { label: string } & TitledSlots &
    Omit<ComponentProps<typeof Memo>, "label" | "children" | "title">,
) {
  const [, others] = splitProps(props, ["label", "children"]);

  return <Memo label={props.label} {...others} title={props.children} />;
}
