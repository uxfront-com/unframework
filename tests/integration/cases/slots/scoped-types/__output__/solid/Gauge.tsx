import { type ComponentProps, type JSX, createMemo, createSignal, splitProps } from "solid-js";

export interface GaugeSlots {
  reading?: (props: {
    size: `${number}px`;
    path: `/users/${string}`;
    pair: [string, number];
    level: "low" | "high";
  }) => JSX.Element;
  unit?: (props: { size: `${number}px`; count: number }) => JSX.Element;
}

export default function Gauge(
  props: GaugeSlots &
    Omit<ComponentProps<"div">, "reading" | "unit" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["reading", "unit", "class"]);

  const [width, setWidth] = createSignal(10);
  const [user] = createSignal("x");
  const doubled = createMemo(() => width() * 2);

  return (
    <div class={props.class ? `gauge ${props.class}` : "gauge"} {...others}>
      <p>
        {props.reading?.({
          get size(): `${number}px` {
            return `${width()}px`;
          },
          get path(): `/users/${string}` {
            return `/users/${user()}`;
          },
          get pair(): [string, number] {
            return [user(), width()];
          },
          get level(): "low" | "high" {
            return width() > 10 ? "high" : "low";
          },
        })}
      </p>
      <p>
        {props.unit?.({
          get size(): `${number}px` {
            return width() > 10 ? `${width()}px` : "0px";
          },
          get count() {
            return doubled();
          },
        })}
      </p>
      <button type="button" onClick={() => setWidth(20)}>
        Grow
      </button>
    </div>
  );
}
