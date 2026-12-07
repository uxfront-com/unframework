import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { size: "sm" | "lg" } & Omit<PropsOf<typeof ControlBase>, "size" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }
>(({ size, class: className, style, ...attributes }) => {
  return (
    <>
      <ShellBase
        class={[`minimal minimal-${size}`, className]}
        {...scopeAttributes(attributes)}
        style={style}
      >
        <ControlBase {...restAttributes(attributes)} />
      </ShellBase>
    </>
  );
});

/** What the consumer passes, but the scope attributes its root keeps. */
function restAttributes(
  attributes: Partial<PropsOf<typeof ControlBase>>,
): Partial<PropsOf<typeof ControlBase>> {
  return Object.fromEntries(
    Object.entries(attributes).filter(([key]) => !key.startsWith("data-uf-")),
  );
}
