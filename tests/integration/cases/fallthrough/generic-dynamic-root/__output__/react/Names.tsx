import Rows from "./Rows";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithoutRef, Ref } from "react";

export type NamesAttributes = Omit<
  ComponentPropsWithoutRef<typeof Rows>,
  "names" | "ordered" | "children" | "rows" | "renderRow"
> & { ref?: Ref<HTMLOListElement | HTMLUListElement> };

export default function Names({
  names,
  ordered,
  className,
  style,
  ...attributes
}: { names: string[]; ordered?: boolean } & NamesAttributes) {
  return (
    <Rows
      rows={names}
      ordered={ordered}
      className={cx("names", className)}
      style={style}
      {...attributes}
      renderRow={({ row }) => <span>{row}</span>}
    />
  );
}
