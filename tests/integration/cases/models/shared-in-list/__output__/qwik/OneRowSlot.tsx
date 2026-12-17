import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface OneRowSlotSlots {
  default$?: QRL<() => JSXOutput>;
}

const rows = ["only"];

export default component$<
  { label: string } & OneRowSlotSlots &
    Omit<PropsOf<"div">, "label" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, default$, class: className, style, ...attributes }) => {
  return (
    <div class={className} style={style} {...attributes}>
      {rows.map((row) => (
        <div key={row} role="group" aria-label={`${label} ${row}`}>
          {default$?.()}
        </div>
      ))}
    </div>
  );
});
