import Card from "./Card";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export default function Shelf(
  props: { filled: boolean } & Omit<ComponentProps<"section">, "filled" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "filled", "class");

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
