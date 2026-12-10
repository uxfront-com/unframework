import Memo from "./Memo";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface CaptionedSlots {
  caption?: JSX.Element;
}

export default function Captioned(
  props: { label: string } & CaptionedSlots &
    Omit<ComponentProps<typeof Memo>, "label" | "caption" | "children">,
) {
  const others = omit(props, "label", "caption");

  return (
    <Memo label={props.label} {...others}>
      {[props.caption]}
    </Memo>
  );
}
