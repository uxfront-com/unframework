import { cx } from "./_unframework/cx";
import { mergeRefs } from "./_unframework/mergeRefs";
import {
  type ComponentPropsWithoutRef,
  type DOMAttributes,
  type ReactNode,
  type Ref,
  useMemo,
} from "react";

export interface RowsBaseSlots<Row> {
  renderRow?: (props: { row: Row }) => ReactNode;
}

export type RowsBaseAttributes = Omit<
  ComponentPropsWithoutRef<"ol"> & ComponentPropsWithoutRef<"ul">,
  | "rows"
  | "ordered"
  | "renderRow"
  | "children"
  | keyof DOMAttributes<HTMLOListElement | HTMLUListElement>
> &
  Omit<
    DOMAttributes<HTMLOListElement | HTMLUListElement>,
    "children" | "dangerouslySetInnerHTML"
  > & { ref?: Ref<HTMLOListElement | HTMLUListElement> };

export default function RowsBase<Row>({
  rows,
  ordered,
  renderRow,
  className,
  style,
  ref,
  ...attributes
}: { rows: Row[]; ordered?: boolean } & RowsBaseSlots<Row> & RowsBaseAttributes) {
  const rootRef = useMemo(() => mergeRefs(ref), [ref]);

  const Tag = ordered ? "ol" : "ul";

  return (
    <Tag className={cx("rows-base", className)} style={style} ref={rootRef} {...attributes}>
      {rows.map((row, index) => (
        <li key={index}>{renderRow?.({ row })}</li>
      ))}
    </Tag>
  );
}
