import { later } from "./later";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Loading, Show, createMemo, omit, untrack } from "solid-js";

export default function LateInput(
  props: { hint: string } & Omit<ComponentProps<"input">, "hint" | "class" | "style"> & {
      class?: string;
      style?: JSX.CSSProperties;
    },
) {
  const others = omit(props, "hint");

  const awaited = createMemo(async () => {
    const text = await untrack(() => later(props.hint));
    return { text };
  });

  return (
    <Loading>
      <Show when={awaited()} keyed>
        {(resolved) => {
          const { text } = resolved;

          return <input type="button" value={text} {...others} />;
        }}
      </Show>
    </Loading>
  );
}
