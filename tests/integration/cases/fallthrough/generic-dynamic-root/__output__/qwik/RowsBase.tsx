import {
  type CSSProperties,
  type ClassList,
  type JSXOutput,
  type PropsOf,
  type QRL,
  component$,
} from "@qwik.dev/core";

export interface RowsBaseSlots<Row> {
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
  }: { rows: Row[]; ordered?: boolean } & RowsBaseSlots<Row> &
    Omit<PropsOf<"ol"> & PropsOf<"ul">, "rows" | "ordered" | "row$" | "class" | "style"> & {
      class?: ClassList;
      style?: CSSProperties;
    }) => {
    const Tag = ordered ? "ol" : "ul";

    return (
      <>
        <Tag class={["rows-base", className]} style={style} {...attributes}>
          {rows.map((row, index) => (
            <li key={index}>{row$?.({ row })}</li>
          ))}
        </Tag>
      </>
    );
  },
);
