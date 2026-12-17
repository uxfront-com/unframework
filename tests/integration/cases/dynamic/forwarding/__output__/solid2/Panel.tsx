import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, children, omit } from "solid-js";

export interface PanelSlots {
  title?: JSX.Element;
  children?: JSX.Element;
}

export default function Panel(
  props: PanelSlots &
    Omit<ComponentProps<"div">, "title" | "children" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "title", "children", "class");

  const content = children(() => props.children);
  return (
    <div class={props.class ? `panel ${props.class}` : "panel"} {...others}>
      <h4>{props.title ?? "Untitled"}</h4>
      <Show when={content()}>
        <div class="body">{content()}</div>
      </Show>
    </div>
  );
}
