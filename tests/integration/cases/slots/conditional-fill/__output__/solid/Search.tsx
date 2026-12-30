import Results from "./Results";
import { type ComponentProps, type JSX, Show, splitProps } from "solid-js";

export default function Search(
  props: { filled: boolean; searching: boolean } & Omit<
    ComponentProps<"main">,
    "filled" | "searching" | "style"
  > & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["filled", "searching"]);

  return (
    <main {...others}>
      <Show
        when={props.filled}
        fallback={<Results searching={props.searching} emptyLabel="No rows" />}
      >
        <Results searching={props.searching} emptyLabel="No rows" empty={"Add a row"} />
      </Show>
    </main>
  );
}
