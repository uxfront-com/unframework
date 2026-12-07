import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentProps, splitProps } from "solid-js";

export default function Minimal(
  props: { size: "sm" | "lg" } & Omit<ComponentProps<typeof ControlBase>, "size">,
) {
  const [, rest] = splitProps(props, ["size", "class", "style"]);

  return (
    <ShellBase
      class={cx(`minimal minimal-${props.size}`, props.class)}
      style={props.style}
      {...scopeAttributes(props)}
    >
      <ControlBase {...restAttributes(rest)} />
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
