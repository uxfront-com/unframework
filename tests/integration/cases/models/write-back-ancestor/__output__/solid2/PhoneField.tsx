import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export interface PhoneFieldModels {
  number?: string;
  onNumberChange?: (value: string) => void;
}

export default function PhoneField(
  props: PhoneFieldModels &
    Omit<ComponentProps<"input">, "number" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "number", "onNumberChange");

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
      {...(isServer ? { value: untrack(number) } : {})}
      ref={modelText(number, setNumber, {})}
      {...others}
    />
  );
}
