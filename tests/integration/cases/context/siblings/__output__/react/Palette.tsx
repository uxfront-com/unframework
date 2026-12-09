import ShadeLabel from "./ShadeLabel";
import Swatch from "./Swatch";
import type { ComponentPropsWithRef } from "react";

export type PaletteAttributes = Omit<ComponentPropsWithRef<"main">, "children">;

export default function Palette({ className, style, ...attributes }: PaletteAttributes) {
  return (
    <main className={className} style={style} {...attributes}>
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
