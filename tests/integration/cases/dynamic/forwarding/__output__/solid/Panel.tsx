import { type ComponentProps, type JSX, Show, children, splitProps } from "solid-js";

export interface PanelSlots {
  title?: JSX.Element;
  children?: JSX.Element;
}

export default function Panel(
  props: PanelSlots &
    Omit<ComponentProps<"div">, "title" | "children" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["title", "children", "class"]);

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
