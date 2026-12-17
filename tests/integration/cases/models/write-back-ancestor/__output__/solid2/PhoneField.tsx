import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface PhoneFieldModels {
  number?: string;
  onNumberChange?: (value: string) => void;
}

export default function PhoneField(
  props: PhoneFieldModels &
    Omit<ComponentProps<"input">, "number" | "class" | "style" | "onInput"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const others = omit(props, "number", "onNumberChange", "onInput");

  const [localNumber, setLocalNumber] = createState<string>("");
  const number = () => (props.number === undefined ? localNumber() : props.number);

  function setNumber(next: string) {
    setLocalNumber(next);
    props.onNumberChange?.(next);
  }

  return (
    <input
      type="text"
      aria-label="Phone"
      value={number()}
      onInput={(event) => {
        setNumber(event.currentTarget.value);
        props.onInput?.(event);
      }}
      {...others}
    />
  );
}
