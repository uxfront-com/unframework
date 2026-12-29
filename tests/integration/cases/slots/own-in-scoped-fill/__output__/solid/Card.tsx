import Caption from "./Caption";
import { type ComponentProps, type JSX, children, splitProps } from "solid-js";

export interface CardSlots {
  children?: JSX.Element;
  hint?: JSX.Element;
}

export default function Card(
  props: { label: string } & CardSlots &
    Omit<ComponentProps<typeof Caption>, "label" | "children" | "hint" | "text"> & {
      text?: ComponentProps<typeof Caption>["text"];
    },
) {
  const [, others] = splitProps(props, ["label", "children", "hint", "text"]);

  const content = children(() => props.children);
  return (
    <Caption
      text={props.text ?? props.label}
      {...others}
      children={(slotProps) => <b>{content() ?? slotProps.text}</b>}
      hint={(slotProps) => <i>{props.hint ?? slotProps.text.toLowerCase()}</i>}
    />
  );
}
