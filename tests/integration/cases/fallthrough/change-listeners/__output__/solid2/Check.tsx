import CheckControl from "./CheckControl";
import { createState } from "./_unframework/createState";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export interface CheckModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export default function Check(
  props: { label: string } & CheckModels &
    Omit<ComponentProps<typeof CheckControl>, "label" | "checked" | "onCheckedChange">,
) {
  const rest = omit(omit(props, "label", "checked", "onCheckedChange", "class", "style"), (name) =>
    String(name).startsWith("data-uf-"),
  );

  const [localChecked, setLocalChecked] = createState<boolean>(false);
  const checked = () => (props.checked === undefined ? localChecked() : props.checked);

  function setChecked(next: boolean) {
    setLocalChecked(next);
    props.onCheckedChange?.(next);
  }

  return (
    <label
      class={props.class ? `check ${props.class}` : "check"}
      style={props.style}
      {...scopeAttributes(props)}
    >
      <CheckControl checked={checked()} onCheckedChange={setChecked} {...rest} />
      <span>{props.label}</span>
    </label>
  );
}
