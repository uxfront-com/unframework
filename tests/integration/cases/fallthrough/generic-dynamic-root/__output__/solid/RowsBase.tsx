import { KeyedFor } from "./_unframework/KeyedFor";
import { type ComponentProps, type JSX, splitProps } from "solid-js";
import { Dynamic } from "solid-js/web";

export interface RowsBaseSlots<Row> {
  row?: (props: { row: Row }) => JSX.Element;
}

export default function RowsBase<Row>(
  props: { rows: Row[]; ordered?: boolean } & RowsBaseSlots<Row> &
    Omit<
      Omit<
        ComponentProps<"ol"> & ComponentProps<"ul">,
        keyof JSX.DOMAttributes<HTMLElementTagNameMap["ol" | "ul"]>
      > &
        JSX.DOMAttributes<HTMLElementTagNameMap["ol" | "ul"]>,
      "rows" | "ordered" | "row" | "style"
    > & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["rows", "ordered", "row", "ref", "class"]);

  return (
    <Dynamic
      component={props.ordered ? "ol" : "ul"}
      class={props.class ? `rows-base ${props.class}` : "rows-base"}
      ref={(element: HTMLElementTagNameMap["ol" | "ul"]) => {
        if (typeof props.ref === "function") props.ref(element);
      }}
      {...others}
    >
      <KeyedFor each={props.rows} by={(row, index) => index}>
        {(row) => (
          <li>
            {props.row?.({
              get row() {
                return row.value;
              },
            })}
          </li>
        )}
      </KeyedFor>
    </Dynamic>
  );
}
