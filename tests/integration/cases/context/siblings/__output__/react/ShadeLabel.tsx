import { ShadeKey } from "./Swatch";
import { type ComponentPropsWithRef, use } from "react";

export type ShadeLabelAttributes = Omit<ComponentPropsWithRef<"p">, "place" | "children">;

export default function ShadeLabel({
  place,
  className,
  style,
  ...attributes
}: { place: string } & ShadeLabelAttributes) {
  const shade = use(ShadeKey) ?? "none";

  return (
    <p className={className} style={style} {...attributes}>
      {place}: {shade}
    </p>
  );
}
