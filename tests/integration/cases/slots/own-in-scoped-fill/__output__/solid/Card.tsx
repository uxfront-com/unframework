import Caption from "./Caption";
import { type ComponentProps, type JSX, children, splitProps } from "solid-js";

export interface CardSlots {
  children?: JSX.Element;
  hint?: JSX.Element;
}

export default function Card(
  props: { label: string } & CardSlots &
    Omit<ComponentProps<typeof Caption>, "label" | "children" | "hint" | "text">,
) {
  const [, others] = splitProps(props, ["label", "children", "hint"]);

  const content = children(() => props.children);
  return (
    <Caption
      text={props.label}
      {...others}
      children={({ text }) => <b>{content() ?? text}</b>}
      hint={({ text }) => <i>{props.hint ?? text.toLowerCase()}</i>}
    />
  );
}
