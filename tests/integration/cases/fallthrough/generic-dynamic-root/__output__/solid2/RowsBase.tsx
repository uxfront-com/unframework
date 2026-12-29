import { KeyedFor } from "./_unframework/KeyedFor";
import { type ComponentProps, Dynamic, type JSX } from "@solidjs/web";
import { omit } from "solid-js";

export interface RowsBaseSlots<Row> {
  row?: (props: { row: Row }) => JSX.Element;
}

export default function RowsBase<Row>(
  props: { rows: Row[]; ordered?: boolean } & RowsBaseSlots<Row> &
    Omit<
      Omit<
        ComponentProps<"ol"> & ComponentProps<"ul">,
        keyof JSX.ElementAttributes<HTMLElementTagNameMap["ol" | "ul"]>
      > &
        JSX.ElementAttributes<HTMLElementTagNameMap["ol" | "ul"]>,
      "rows" | "ordered" | "row" | "class" | "style"
    > & { class?: string; style?: JSX.CSSProperties },
) {
  const others = omit(props, "rows", "ordered", "row", "ref", "class");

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
