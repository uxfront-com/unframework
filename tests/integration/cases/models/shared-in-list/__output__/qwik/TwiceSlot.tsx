import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface TwiceSlotSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & TwiceSlotSlots &
    Omit<PropsOf<"div">, "label" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, default$, class: className, style, ...attributes }) => {
  return (
    <div class={className} style={style} {...attributes}>
      <div role="group" aria-label={`${label} first`}>
        {default$?.()}
      </div>
      <div role="group" aria-label={`${label} second`}>
        {default$?.()}
      </div>
    </div>
  );
});
