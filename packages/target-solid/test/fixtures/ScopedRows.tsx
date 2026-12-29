import {
  type ComponentProps,
  For,
  type JSX,
  createMemo,
  createSignal,
  splitProps,
  untrack,
} from "solid-js";

export interface ScopedRowsSlots {
  row?: (props: { row: { id: string; name: string } }) => JSX.Element;
}

export default function ScopedRows(
  props: ScopedRowsSlots &
    Omit<ComponentProps<"div">, "row" | "style"> & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["row"]);

  const [rows, setRows] = createSignal([
    { id: "x", name: "Xray" },
    { id: "y", name: "Yankee" },
  ]);

  return (
    <div {...others}>
      <ul>
        <KeyedFor each={rows()} by={(row) => row.id}>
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
      </ul>
      <button
        type="button"
        onClick={() =>
          setRows(rows().map((row) => (row.id === "x" ? { id: "x", name: "Xenon" } : row)))
        }
      >
        Rename
      </button>
    </div>
  );
}

/** A list whose rows follow their keys, so a row keeps its element while the list reorders and while its item is replaced. */
function KeyedFor<T>(props: {
  each: readonly T[];
  by: (item: T, index: number) => unknown;
  children: (row: { readonly value: T; readonly index: number }) => JSX.Element;
}): JSX.Element {
  const items = createMemo(() => {
    const rows = new Map<unknown, T>();
    props.each.forEach((item, index) => {
      const key = props.by(item, index);
      rows.set(rows.has(key) ? {} : key, item);
    });
    return rows;
  });
  return (
    <For each={[...items().keys()]}>
      {(key, index) => {
        const item = createMemo(() => items().get(key) as T);
        return untrack(() =>
          props.children({
            get value() {
              return item();
            },
            get index() {
              return index();
            },
          }),
        );
      }}
    </For>
  );
}
