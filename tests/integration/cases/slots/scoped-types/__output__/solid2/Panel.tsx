import Gauge from "./Gauge";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function Panel(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const others = omit(props, "class");

  return (
    <section class={props.class ? `panel ${props.class}` : "panel"} aria-label="Panel" {...others}>
      <Gauge
        reading={(slotProps) => (
          <a href={slotProps.path} data-level={slotProps.level}>
            {slotProps.size} {slotProps.pair[0]} {slotProps.pair[1]}
          </a>
        )}
        unit={(slotProps) => (
          <b>
            {slotProps.size} {slotProps.count}
          </b>
        )}
      />
    </section>
  );
}
