import CheckControl from "./CheckControl";
import { scopeAttributes } from "./_unframework/scopeAttributes";
import { type ComponentProps, createSignal, splitProps } from "solid-js";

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
  const [, rest] = splitProps(props, [
    "label",
    "onToggled",
    "checked",
    "onCheckedChange",
    "class",
    "style",
    "onChange",
  ]);

  const [localChecked, setLocalChecked] = createSignal<boolean>(false);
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
        {...restAttributes(rest)}
      />
      <span>{props.label}</span>
    </label>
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
