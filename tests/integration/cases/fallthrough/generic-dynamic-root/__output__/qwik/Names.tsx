import Rows from "./Rows";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { names: string[]; ordered?: boolean } & Omit<
    PropsOf<"ol"> & PropsOf<"ul">,
    "names" | "ordered" | "class" | "style" | "rows" | "row$"
  > & { class?: ClassList; style?: CSSProperties }
>(({ names, ordered, class: className, style, ...attributes }) => {
  return (
    <>
      <Rows
        rows={names}
        ordered={ordered}
        class={["names", className]}
        row$={({ row }) => <span>{row}</span>}
        style={style}
        {...attributes}
      />
    </>
  );
});
