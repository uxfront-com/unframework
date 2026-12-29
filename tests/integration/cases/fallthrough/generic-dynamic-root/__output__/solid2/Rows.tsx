import RowsBase from "./RowsBase";
import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface RowsSlots<Row> {
  row?: (props: { row: Row }) => JSX.Element;
}

export default function Rows<Row>(
  props: { rows: Row[]; ordered?: boolean } & RowsSlots<Row> &
    Omit<ComponentProps<typeof RowsBase>, "rows" | "ordered" | "row">,
) {
  const others = omit(props, "rows", "ordered", "row", "class");

  return (
    <RowsBase
      rows={props.rows}
      ordered={props.ordered}
      class={props.class ? `rows ${props.class}` : "rows"}
      {...others}
      row={(slotProps) =>
        props.row?.({
          get row() {
            return slotProps.row;
          },
        })
      }
    />
  );
}
