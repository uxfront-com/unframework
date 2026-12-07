import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface ControlBaseModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export default function ControlBase(
  props: ControlBaseModels &
    Omit<ComponentProps<"input">, "checked" | "style" | "onKeyDown" | "onChange"> & {
      style?: JSX.CSSProperties;
      onKeyDown?: Extract<ComponentProps<"input">["onKeyDown"], (event: never) => void>;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["checked", "onCheckedChange", "onKeyDown", "onChange"]);

  const [localChecked, setLocalChecked] = createSignal<boolean>(false);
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
      checked={checked()}
      onChange={(event_1) => {
        setChecked(event_1.currentTarget.checked);
        props.onChange?.(event_1);
      }}
      onKeyDown={(event) => {
        toggleOnEnter(event);
        props.onKeyDown?.(event);
      }}
      {...others}
    />
  );
}
