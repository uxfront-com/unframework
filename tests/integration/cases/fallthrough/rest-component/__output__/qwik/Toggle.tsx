import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { size: "sm" | "lg"; label: string } & Omit<
    PropsOf<typeof ControlBase>,
    "size" | "label" | "class" | "style"
  > & { class?: ClassList; style?: CSSProperties }
>(({ size, label, class: className, style, ...attributes }) => {
  return (
    <>
      <ShellBase
        class={[`toggle toggle-${size}`, className]}
        {...scopeAttributes(attributes)}
        style={style}
      >
        <ControlBase class={["toggle-field"]} {...restAttributes(attributes)} />
        <span>{label}</span>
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
