import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  Slot,
  component$,
} from "@qwik.dev/core";

export interface FrameEvents {
  onEdited$?: QRL<() => void>;
}

export default component$<
  FrameEvents &
    Omit<PropsOf<"div">, "onEdited$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ onEdited$, class: className, style, onInput$, ...attributes }) => {
  return (
    <div
      onInput$={[$(() => onEdited$?.()), onInput$]}
      class={className}
      style={style}
      {...attributes}
    >
      <Slot />
    </div>
  );
});
