import { later } from "./later";
import { type ComponentProps, Dynamic, type JSX } from "@solidjs/web";
import { Loading, Show, createMemo, omit, untrack } from "solid-js";

export default function Late(
  props: { name: string; link?: boolean } & Omit<
    Omit<
      ComponentProps<"a"> & ComponentProps<"button">,
      keyof JSX.ElementAttributes<HTMLElementTagNameMap["a" | "button"]>
    > &
      JSX.ElementAttributes<HTMLElementTagNameMap["a" | "button"]>,
    "name" | "link" | "class" | "style"
  > & { class?: string; style?: JSX.CSSProperties },
) {
  const others = omit(props, "name", "link", "ref");

  const awaited = createMemo(async () => {
    const text = await untrack(() => later(props.name));
    return { text };
  });

  return (
    <Loading>
      <Show when={awaited()} keyed>
        {(resolved) => {
          const { text } = resolved;

          return (
            <Dynamic
              component={props.link ? "a" : "button"}
              ref={(element: HTMLElementTagNameMap["a" | "button"]) => {
                if (typeof props.ref === "function") props.ref(element);
              }}
              {...others}
            >
              {text}
            </Dynamic>
          );
        }}
      </Show>
    </Loading>
  );
}
