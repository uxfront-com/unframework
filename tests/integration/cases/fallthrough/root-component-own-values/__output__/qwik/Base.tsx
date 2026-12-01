import type { Tone } from "./tone";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type QRL,
  component$,
  useComputed$,
  useSignal,
} from "@qwik.dev/core";

export interface BaseEvents {
  onClick$?: QRL<(count: number) => void>;
}

export interface BaseModels {
  value?: string;
  onValueChange$?: QRL<(value: string) => void>;
}

export default component$<
  { text: string; tone?: Tone } & BaseEvents &
    BaseModels &
    Omit<
      PropsOf<"button">,
      "text" | "tone" | "onClick$" | "value" | "onValueChange$" | "class" | "style"
    > & { class?: ClassList; style?: CSSProperties }
>(
  ({
    text,
    tone = "plain",
    onClick$,
    value: valueProp,
    onValueChange$,
    class: className,
    style,
    ...attributes
  }) => {
    const valueLocal = useSignal<string>("idle");
    const value = useComputed$(() => (valueProp === undefined ? valueLocal.value : valueProp));

    const setValue = $(async (next: string) => {
      if (valueProp === undefined) valueLocal.value = next;
      await onValueChange$?.(next);
    });

    const press = $(async () => {
      await setValue("pressed");
      onClick$?.(42);
    });

    return (
      <button
        type="button"
        class={["base own", className]}
        data-tone={tone}
        onClick$={press}
        style={style}
        {...attributes}
      >
        {text}: {value.value}
      </button>
    );
  },
);
