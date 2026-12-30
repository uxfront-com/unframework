import Results from "./Results";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Show, omit } from "solid-js";

export default function Search(
  props: { filled: boolean; searching: boolean } & Omit<
    ComponentProps<"main">,
    "filled" | "searching" | "class" | "style"
  > & { class?: string; style?: JSX.CSSProperties },
) {
  const others = omit(props, "filled", "searching");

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
