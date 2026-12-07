import ShellBase from "./ShellBase";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  type Signal,
  component$,
} from "@qwik.dev/core";

export default component$<
  { label: string } & Omit<PropsOf<"input">, "label" | "class" | "style" | "ref"> & {
      class?: ClassList;
      style?: CSSProperties;
      ref?: Signal<Element | undefined>;
    }
>(({ label, class: className, style, ref, ...attributes }) => {
  return (
    <>
      <ShellBase {...scopeAttributes(attributes)} ref={ref}>
        <span>{label}</span>
        <input class={className} style={style} {...restAttributes(attributes)} />
      </ShellBase>
    </>
  );
});

/** What the consumer passes, but the scope attributes its root keeps. */
function restAttributes(attributes: PropsOf<"input">): PropsOf<"input"> {
  return Object.fromEntries(
    Object.entries(attributes).filter(([key]) => !key.startsWith("data-uf-")),
  );
}
