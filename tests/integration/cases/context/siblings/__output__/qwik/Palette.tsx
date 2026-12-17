import ShadeLabel from "./ShadeLabel";
import Swatch from "./Swatch";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"main">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <main class={className} style={style} {...attributes}>
      <Swatch name="red" ticks={3}>
        <ShadeLabel place="First" />
      </Swatch>
      <Swatch name="blue" ticks={1}>
        <ShadeLabel place="Second" />
      </Swatch>
      <ShadeLabel place="Outside" />
    </main>
  );
});
