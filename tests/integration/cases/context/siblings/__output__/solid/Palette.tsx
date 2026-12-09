import ShadeLabel from "./ShadeLabel";
import Swatch from "./Swatch";
import type { ComponentProps, JSX } from "solid-js";

export default function Palette(
  props: Omit<ComponentProps<"main">, "style"> & { style?: JSX.CSSProperties },
) {
  return (
    <main {...props}>
      <Swatch name="red" ticks={3}>
        <ShadeLabel place="First" />
      </Swatch>
      <Swatch name="blue" ticks={1}>
        <ShadeLabel place="Second" />
      </Swatch>
      <ShadeLabel place="Outside" />
    </main>
  );
}
