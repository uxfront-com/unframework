import { NameKey } from "./NameProvider";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";
import { useContext } from "solid-js";

export default function NameReader(
  props: Omit<ComponentProps<"span">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [none] = createState("none");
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
