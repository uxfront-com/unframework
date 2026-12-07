import ShellBase from "./ShellBase";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export default function Field(
  props: { label: string } & Omit<ComponentProps<"input">, "label" | "class" | "style" | "ref"> & {
      class?: string;
      style?: JSX.CSSProperties;
    } & Pick<ComponentProps<typeof ShellBase>, "ref">,
) {
  const rest = omit(omit(props, "label", "ref"), (name) => String(name).startsWith("data-uf-"));

  return (
    <ShellBase {...scopeAttributes(props)} ref={props.ref}>
      <span>{props.label}</span>
      <input {...rest} />
    </ShellBase>
  );
}
