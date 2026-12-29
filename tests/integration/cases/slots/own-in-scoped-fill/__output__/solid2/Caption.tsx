import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface CaptionSlots {
  children?: (props: { text: string }) => JSX.Element;
  hint?: (props: { text: string }) => JSX.Element;
}

export default function Caption(
  props: { text: string } & CaptionSlots &
    Omit<ComponentProps<"p">, "text" | "children" | "hint" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "text", "children", "hint", "class");

  return (
    <p class={props.class ? `caption ${props.class}` : "caption"} {...others}>
      <span class="caption-text">
        {props.children?.({
          get text() {
            return props.text;
          },
        })}
      </span>{" "}
      <small>
        {props.hint?.({
          get text() {
            return props.text;
          },
        })}
      </small>
    </p>
  );
}
