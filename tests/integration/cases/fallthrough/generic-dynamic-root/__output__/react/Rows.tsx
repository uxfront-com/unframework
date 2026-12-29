import RowsBase from "./RowsBase";
import { cx } from "./_unframework/cx";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";

export interface RowsSlots<Row> {
  renderRow?: (props: { row: Row }) => ReactNode;
}

export type RowsAttributes = Omit<
  ComponentPropsWithoutRef<typeof RowsBase>,
  "rows" | "ordered" | "renderRow" | "children"
> & { ref?: Ref<HTMLOListElement | HTMLUListElement> };

export default function Rows<Row>({
  rows,
  ordered,
  renderRow,
  className,
  style,
  ...attributes
}: { rows: Row[]; ordered?: boolean } & RowsSlots<Row> & RowsAttributes) {
  return (
    <RowsBase
      rows={rows}
      ordered={ordered}
      className={cx("rows", className)}
      style={style}
      {...attributes}
      renderRow={({ row }) => renderRow?.({ row })}
    />
  );
}
