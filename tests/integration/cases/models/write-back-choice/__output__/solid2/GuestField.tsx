import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, isServer } from "@solidjs/web";
import { omit, untrack } from "solid-js";

export interface GuestFieldModels {
  name?: string;
  onNameChange?: (value: string) => void;
}

export default function GuestField(
  props: GuestFieldModels &
    Omit<ComponentProps<"input">, "name" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "name", "onNameChange");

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
      {...(isServer ? { value: untrack(name) } : {})}
      ref={modelText(name, setName, {})}
      {...others}
    />
  );
}
