import { createState } from "./_unframework/createState";
import { modelChecked } from "./_unframework/modelChecked";
import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export interface ControlBaseModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export default function ControlBase(
  props: ControlBaseModels &
    Omit<ComponentProps<"input">, "checked" | "class" | "style" | "onKeyDown" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onKeyDown?: Extract<ComponentProps<"input">["onKeyDown"], (event: never) => void>;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "checked", "onCheckedChange", "onKeyDown", "onChange");

  const [localChecked, setLocalChecked] = createState<boolean>(false);
  const checked = () => (props.checked === undefined ? localChecked() : props.checked);

  function setChecked(next: boolean) {
    setLocalChecked(next);
    props.onCheckedChange?.(next);
  }

  function toggleOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter") setChecked(!checked());
  }

  return (
    <input
      type="checkbox"
      role="switch"
      {...(isServer ? { checked: untrack(checked) } : {})}
      onChange={(event_1) => {
        setChecked(event_1.currentTarget.checked);
        props.onChange?.(event_1);
      }}
      ref={modelChecked(checked)}
      onKeyDown={(event) => {
        toggleOnEnter(event);
        props.onKeyDown?.(event);
      }}
      {...others}
    />
  );
}
