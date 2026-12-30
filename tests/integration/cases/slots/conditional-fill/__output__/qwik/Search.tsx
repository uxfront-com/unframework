import Results from "./Results";
import { type CSSProperties, type ClassList, type PropsOf, component$ } from "@qwik.dev/core";

export default component$<
  { filled: boolean; searching: boolean } & Omit<
    PropsOf<"main">,
    "filled" | "searching" | "class" | "style"
  > & { class?: ClassList; style?: CSSProperties }
>(({ filled, searching, class: className, style, ...attributes }) => {
  return (
    <main class={className} style={style} {...attributes}>
      {filled ? (
        <Results searching={searching} emptyLabel="No rows" empty$={() => "Add a row"} />
      ) : (
        <Results searching={searching} emptyLabel="No rows" />
      )}
    </main>
  );
});
