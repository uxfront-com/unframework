import RowsBase from "./RowsBase";
import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface RowsSlots<Row> {
  row$?: QRL<(props: { row: Row }) => JSXOutput>;
}

export default component$(
  <Row,>({
    rows,
    ordered,
    row$,
    class: className,
    style,
    ...attributes
  }: { rows: Row[]; ordered?: boolean } & RowsSlots<Row> &
    Omit<PropsOf<"ol"> & PropsOf<"ul">, "rows" | "ordered" | "row$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }) => {
    return (
      <>
        <RowsBase
          rows={rows}
          ordered={ordered}
          class={["rows", className]}
          row$={({ row }) => <>{row$?.({ row })}</>}
          style={style}
          {...attributes}
        />
      </>
    );
  },
);
