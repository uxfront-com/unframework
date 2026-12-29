import RowsBase from "./RowsBase";
import { type ComponentProps, type JSX, splitProps } from "solid-js";

export interface RowsSlots<Row> {
  row?: (props: { row: Row }) => JSX.Element;
}

export default function Rows<Row>(
  props: { rows: Row[]; ordered?: boolean } & RowsSlots<Row> &
    Omit<ComponentProps<typeof RowsBase>, "rows" | "ordered" | "row">,
) {
  const [, others] = splitProps(props, ["rows", "ordered", "row", "class"]);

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
