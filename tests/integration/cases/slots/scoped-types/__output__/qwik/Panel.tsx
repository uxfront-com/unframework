import Gauge from "./Gauge";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  return (
    <section class={["panel", className]} aria-label="Panel" style={style} {...attributes}>
      <Gauge
        reading$={({ size, path, pair, level }) => (
          <a href={path} data-level={level}>
            {size} {pair[0]} {pair[1]}
          </a>
        )}
        unit$={({ size, count }) => (
          <b>
            {size} {count}
          </b>
        )}
      />
    </section>
  );
});
