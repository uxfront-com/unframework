import Caption from "./Caption";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface CardSlots {
  default$?: QRL<() => JSXOutput>;
  hint$?: QRL<() => JSXOutput>;
}

export default component$<
  { label: string } & CardSlots &
    Omit<PropsOf<typeof Caption>, "label" | "default$" | "hint$" | "class" | "style" | "text"> &
    Partial<Pick<PropsOf<typeof Caption>, "text">> & { class?: ClassList; style?: CSSProperties }
>(({ label, default$, hint$, class: className, style, ...attributes }) => {
  return (
    <>
      <Caption
        text={label}
        default$={({ text }) => <b>{default$?.() ?? text}</b>}
        hint$={({ text }) => <i>{hint$?.() ?? text.toLowerCase()}</i>}
        class={className}
        style={style}
        {...attributes}
      />
    </>
  );
});
