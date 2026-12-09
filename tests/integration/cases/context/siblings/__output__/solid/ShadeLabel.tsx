import { ShadeKey } from "./Swatch";
import { type ComponentProps, type JSX, splitProps, useContext } from "solid-js";

export default function ShadeLabel(
  props: { place: string } & Omit<ComponentProps<"p">, "place" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["place"]);

  const shade = useContext(ShadeKey) ?? "none";

  return (
    <p {...others}>
      {props.place}: {shade}
    </p>
  );
}
