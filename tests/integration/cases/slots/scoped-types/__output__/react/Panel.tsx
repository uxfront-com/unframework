import Gauge from "./Gauge";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export type PanelAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Panel({ className, style, ...attributes }: PanelAttributes) {
  return (
    <section className={cx("panel", className)} aria-label="Panel" style={style} {...attributes}>
      <Gauge
        renderReading={({ size, path, pair, level }) => (
          <a href={path} data-level={level}>
            {size} {pair[0]} {pair[1]}
          </a>
        )}
        renderUnit={({ size, count }) => (
          <b>
            {size} {count}
          </b>
        )}
      />
    </section>
  );
}
