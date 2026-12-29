import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export interface GaugeSlots {
  reading$?: QRL<
    (props: {
      size: `${number}px`;
      path: `/users/${string}`;
      pair: [string, number];
      level: "low" | "high";
    }) => JSXOutput
  >;
  unit$?: QRL<(props: { size: `${number}px`; count: number }) => JSXOutput>;
}

export default component$<
  GaugeSlots &
    Omit<PropsOf<"div">, "reading$" | "unit$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ reading$, unit$, class: className, style, ...attributes }) => {
  const width = useSignal(10);
  const user = useSignal("x");
  const doubled = useComputed$(() => width.value * 2);

  return (
    <div class={["gauge", className]} style={style} {...attributes}>
      <p>
        {reading$?.({
          size: `${width.value}px`,
          path: `/users/${user.value}`,
          pair: [user.value, width.value],
          level: width.value > 10 ? "high" : "low",
        })}
      </p>
      <p>
        {unit$?.({ size: width.value > 10 ? `${width.value}px` : "0px", count: doubled.value })}
      </p>
      <button type="button" onClick$={() => (width.value = 20)}>
        Grow
      </button>
    </div>
  );
});
