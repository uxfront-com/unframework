import Accent from "./Accent";
import { type ComponentProps, splitProps } from "solid-js";

export default function Wrap(
  props: { text: string } & Omit<ComponentProps<typeof Accent>, "text">,
) {
  const [, others] = splitProps(props, ["text"]);

  return <Accent text={props.text} {...others} />;
}
