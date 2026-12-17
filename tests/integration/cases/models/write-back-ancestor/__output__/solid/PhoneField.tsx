import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface PhoneFieldModels {
  number?: string;
  onNumberChange?: (value: string) => void;
}

export default function PhoneField(
  props: PhoneFieldModels &
    Omit<ComponentProps<"input">, "number" | "style" | "onInput"> & {
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["number", "onNumberChange", "onInput"]);

  const [localNumber, setLocalNumber] = createSignal<string>("");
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
