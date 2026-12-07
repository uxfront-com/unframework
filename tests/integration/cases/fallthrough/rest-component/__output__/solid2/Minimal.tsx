import ControlBase from "./ControlBase";
import ShellBase from "./ShellBase";
import { cx } from "./_unframework/cx";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export default function Minimal(
  props: { size: "sm" | "lg" } & Omit<ComponentProps<typeof ControlBase>, "size">,
) {
  const rest = omit(omit(props, "size", "class", "style"), (name) =>
    String(name).startsWith("data-uf-"),
  );

  return (
    <ShellBase
      class={cx(`minimal minimal-${props.size}`, props.class)}
      style={props.style}
      {...scopeAttributes(props)}
    >
      <ControlBase {...rest} />
    </ShellBase>
  );
}
