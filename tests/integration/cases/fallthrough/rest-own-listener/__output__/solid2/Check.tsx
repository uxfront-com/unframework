import CheckControl from "./CheckControl";
import { createState } from "./_unframework/createState";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

export interface CheckEvents {
  onToggled?: () => void;
}

export interface CheckModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export default function Check(
  props: { label: string } & CheckEvents &
    CheckModels &
    Omit<
      ComponentProps<typeof CheckControl>,
      "label" | "onToggled" | "checked" | "onCheckedChange" | "onChange"
    > & {
      onChange?: Extract<ComponentProps<typeof CheckControl>["onChange"], (event: never) => void>;
    },
) {
  const rest = omit(
    omit(props, "label", "onToggled", "checked", "onCheckedChange", "class", "style", "onChange"),
    (name) => String(name).startsWith("data-uf-"),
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
      <CheckControl
        checked={checked()}
        onCheckedChange={setChecked}
        title="Check's own"
        onChange={(event) => {
          props.onToggled?.();
          props.onChange?.(event);
        }}
        {...rest}
      />
      <span>{props.label}</span>
    </label>
  );
}
