import Base from "./Base";
import type { Tone } from "./tone";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useSignal,
} from "@qwik.dev/core";

export interface AccentEvents {
  onPressed$?: QRL<() => void>;
}

export default component$<
  { text: string } & AccentEvents &
    Omit<PropsOf<typeof Base>, "text" | "onPressed$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ text, onPressed$, class: className, style, onClick$, ...attributes }) => {
  const mood = useSignal<Tone>("loud");

  return (
    <>
      <Base
        text={text}
        tone={mood.value}
        onClick$={(count) => {
          onPressed$?.();
          onClick$?.(count);
        }}
        class={className}
        style={style}
        {...attributes}
      />
    </>
  );
});
