import ShellBase from "./ShellBase";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export default function Field(
  props: { label: string } & Omit<ComponentProps<"input">, "label" | "style" | "ref"> & {
      style?: JSX.CSSProperties;
    } & Pick<ComponentProps<typeof ShellBase>, "ref">,
) {
  const [, rest] = splitProps(props, ["label", "ref"]);

  return (
    <ShellBase {...scopeAttributes(props)} ref={props.ref}>
      <span>{props.label}</span>
      <input {...restAttributes(rest)} />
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
