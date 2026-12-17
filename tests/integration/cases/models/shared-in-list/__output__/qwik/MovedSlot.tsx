import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

export interface MovedSlotSlots {
  default$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & MovedSlotSlots &
    Omit<PropsOf<"div">, "label" | "default$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, default$, class: className, style, ...attributes }) => {
  const moved = useSignal(false);

  return (
    <div class={className} style={style} {...attributes}>
      <>
        {!moved.value ? (
          <div role="group" aria-label={`${label} top`}>
            {default$?.()}
          </div>
        ) : null}
      </>
      <button type="button" onClick$={() => (moved.value = !moved.value)}>
        Move {label}
      </button>
      {moved.value ? (
        <div role="group" aria-label={`${label} bottom`}>
          {default$?.()}
        </div>
      ) : null}
    </div>
  );
});
