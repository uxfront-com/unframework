import Memo from "./Memo";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface CaptionedSlots {
  caption$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & CaptionedSlots &
    Omit<PropsOf<typeof Memo>, "label" | "caption$" | "class" | "style" | "default$"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ label, caption$, class: className, style, ...attributes }) => {
  return (
    <>
      <Memo
        label={label}
        default$={() => <>{caption$?.()}</>}
        class={className}
        style={style}
        {...attributes}
      />
    </>
  );
});
