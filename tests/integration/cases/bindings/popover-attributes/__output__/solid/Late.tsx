import { later } from "./later";
import {
  type ComponentProps,
  type JSX,
  Show,
  Suspense,
  createResource,
  splitProps,
} from "solid-js";
import { Dynamic } from "solid-js/web";

export default function Late(
  props: { name: string; link?: boolean } & Omit<
    Omit<
      ComponentProps<"a"> & ComponentProps<"button">,
      keyof JSX.DOMAttributes<HTMLElementTagNameMap["a" | "button"]>
    > &
      JSX.DOMAttributes<HTMLElementTagNameMap["a" | "button"]>,
    "name" | "link" | "style"
  > & { style?: JSX.CSSProperties },
) {
  const [, others] = splitProps(props, ["name", "link", "ref"]);

  const [awaited] = createResource(async () => {
    const text = await later(props.name);
    return { text };
  });

  return (
    <Suspense>
      <Show when={awaited()}>
        {(resolved) => {
          const { text } = resolved();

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
    </Suspense>
  );
}
