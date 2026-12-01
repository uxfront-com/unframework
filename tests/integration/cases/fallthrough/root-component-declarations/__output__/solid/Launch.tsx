import Primary from "./Primary";
import { type ComponentProps, splitProps } from "solid-js";

export default function Launch(
  props: { text: string } & Omit<ComponentProps<typeof Primary>, "text">,
) {
  const [, others] = splitProps(props, ["text"]);

  return <Primary text={props.text} {...others} />;
}
