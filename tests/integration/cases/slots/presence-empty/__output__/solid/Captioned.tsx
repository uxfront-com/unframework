import Memo from "./Memo";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface CaptionedSlots {
  caption?: JSX.Element;
}

export default function Captioned(
  props: { label: string } & CaptionedSlots &
    Omit<ComponentProps<typeof Memo>, "label" | "caption" | "children">,
) {
  const [, others] = splitProps(props, ["label", "caption"]);

  return (
    <Memo label={props.label} {...others}>
      {[props.caption]}
    </Memo>
  );
}
