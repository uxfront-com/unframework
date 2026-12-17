import { type ComponentProps, type JSX, createSignal, splitProps } from "solid-js";

export interface GuestFieldModels {
  name?: string;
  onNameChange?: (value: string) => void;
}

export default function GuestField(
  props: GuestFieldModels &
    Omit<ComponentProps<"input">, "name" | "style" | "onInput"> & {
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const [, others] = splitProps(props, ["name", "onNameChange", "onInput"]);

  const [localName, setLocalName] = createSignal<string>("");
  const name = () => (props.name === undefined ? localName() : props.name);

  function setName(next: string) {
    setLocalName(next);
    props.onNameChange?.(next);
  }

  return (
    <input
      type="text"
      aria-label="Guest"
      value={name()}
      onInput={(event) => {
        setName(event.currentTarget.value);
        props.onInput?.(event);
      }}
      {...others}
    />
  );
}
