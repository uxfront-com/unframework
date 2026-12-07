import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export default function Toggle(
  props: { size: "sm" | "lg"; label: string } & Omit<
    ComponentProps<typeof ControlBase>,
    "size" | "label"
  >,
) {
  const rest = omit(omit(props, "size", "label", "class", "style"), (name) =>
    String(name).startsWith("data-uf-"),
  );

  return (
    <ShellBase
      class={cx(`toggle toggle-${props.size}`, props.class)}
      style={props.style}
      {...scopeAttributes(props)}
    >
      <ControlBase class="toggle-field" {...rest} />
      <span>{props.label}</span>
    </ShellBase>
  );
}
