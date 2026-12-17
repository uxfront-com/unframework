import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface GuestFieldModels {
  name?: string;
  onNameChange?: (value: string) => void;
}

export default function GuestField(
  props: GuestFieldModels &
    Omit<ComponentProps<"input">, "name" | "class" | "style" | "onInput"> & {
      class?: string;
      style?: JSX.CSSProperties;
      onInput?: Extract<ComponentProps<"input">["onInput"], (event: never) => void>;
    },
) {
  const others = omit(props, "name", "onNameChange", "onInput");

  const [localName, setLocalName] = createState<string>("");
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
