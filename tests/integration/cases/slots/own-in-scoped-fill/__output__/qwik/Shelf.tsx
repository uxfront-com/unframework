import Card from "./Card";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { filled: boolean } & Omit<PropsOf<"section">, "filled" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ filled, class: className, style, ...attributes }) => {
  return (
    <section class={["shelf", className]} style={style} {...attributes}>
      {filled ? (
        <Card label="Filled" default$={() => "Own text"} hint$={() => "Own hint"} />
      ) : (
        <Card label="Empty" />
      )}
    </section>
  );
});
