import Card from "./Card";
import { type ComponentProps, type JSX, Show, splitProps } from "solid-js";

export default function Shelf(
  props: { filled: boolean } & Omit<ComponentProps<"section">, "filled" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["filled", "class"]);

  return (
    <section class={props.class ? `shelf ${props.class}` : "shelf"} {...others}>
      <Show when={props.filled} fallback={<Card label="Empty" />}>
        <Card label="Filled" hint={"Own hint"}>
          Own text
        </Card>
      </Show>
    </section>
  );
}
