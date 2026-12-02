import Card from "./Card";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithRef } from "react";

export type ShelfAttributes = Omit<ComponentPropsWithRef<"section">, "filled" | "children">;

export default function Shelf({
  filled,
  className,
  style,
  ...attributes
}: { filled: boolean } & ShelfAttributes) {
  return (
    <section className={cx("shelf", className)} style={style} {...attributes}>
      {filled ? (
        <Card label="Filled" hint="Own hint">
          Own text
        </Card>
      ) : (
        <Card label="Empty" />
      )}
    </section>
  );
}
