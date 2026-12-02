import Base from "./Base";
import { type ComponentProps, splitProps } from "solid-js";

export default function Primary(
  props: { text: string } & Omit<ComponentProps<typeof Base>, "text">,
) {
  const [, others] = splitProps(props, ["text"]);

  return <Base text={props.text} {...others} />;
}
