import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentProps, splitProps } from "solid-js";

export default function Toggle(
  props: { size: "sm" | "lg"; label: string } & Omit<
    ComponentProps<typeof ControlBase>,
    "size" | "label"
  >,
) {
  const [, rest] = splitProps(props, ["size", "label", "class", "style"]);

  return (
    <ShellBase
      class={cx(`toggle toggle-${props.size}`, props.class)}
      style={props.style}
      {...scopeAttributes(props)}
    >
      <ControlBase class="toggle-field" {...restAttributes(rest)} />
      <span>{props.label}</span>
    </ShellBase>
  );
}

/** What the consumer passes, but the scope attributes of the styled parents, which the root keeps. */
function restAttributes(rest: object): Record<string, unknown> {
  const attributes: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) {
    if (!name.startsWith("data-uf-")) attributes[name] = value;
  }
  return attributes;
}
