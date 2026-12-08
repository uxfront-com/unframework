import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface CheckControlModels {
  checked?: boolean;
  onCheckedChange?: (value: boolean) => void;
}

export default function CheckControl(
  props: CheckControlModels &
    Omit<ComponentProps<"input">, "checked" | "class" | "style" | "onChange"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onChange?: Extract<ComponentProps<"input">["onChange"], (event: never) => void>;
    },
) {
  const others = omit(props, "checked", "onCheckedChange", "onChange");

  const [localChecked, setLocalChecked] = createState<boolean>(false);
  const checked = () => (props.checked === undefined ? localChecked() : props.checked);

  function setChecked(next: boolean) {
    setLocalChecked(next);
    props.onCheckedChange?.(next);
  }

  return (
    <input
      type="checkbox"
      checked={checked()}
      onChange={(event) => {
        setChecked(event.currentTarget.checked);
        props.onChange?.(event);
      }}
      {...others}
    />
  );
}
