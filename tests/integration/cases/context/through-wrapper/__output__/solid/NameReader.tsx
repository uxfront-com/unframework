import { NameKey } from "./NameProvider";
import { type ComponentProps, type JSX, createSignal, useContext } from "solid-js";

export default function NameReader(
  props: Omit<ComponentProps<"span">, "style"> & { style?: JSX.CSSProperties },
) {
  const [none] = createSignal("none");
  const name = useContext(NameKey) ?? {
    get value() {
      return none();
    },
  };

  return (
    <span data-part="consumer" {...props}>
      {name.value}
    </span>
  );
}
