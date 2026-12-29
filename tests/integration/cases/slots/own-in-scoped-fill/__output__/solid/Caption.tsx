import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface CaptionSlots {
  children?: (props: { text: string }) => JSX.Element;
  hint?: (props: { text: string }) => JSX.Element;
}

export default function Caption(
  props: { text: string } & CaptionSlots &
    Omit<ComponentProps<"p">, "text" | "children" | "hint" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["text", "children", "hint", "class"]);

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
