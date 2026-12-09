import { ShadeKey } from "./Swatch";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, useContext } from "solid-js";

export default function ShadeLabel(
  props: { place: string } & Omit<ComponentProps<"p">, "place" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "place");

  const shade = useContext(ShadeKey) ?? "none";

  return (
    <p {...others}>
      {props.place}: {shade}
    </p>
  );
}
