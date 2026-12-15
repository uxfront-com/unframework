import { later } from "./later";
import {
  type ComponentProps,
  type JSX,
  Show,
  Suspense,
  createResource,
  splitProps,
} from "solid-js";

export default function LateInput(
  props: { hint: string } & Omit<ComponentProps<"input">, "hint" | "style"> & {
      style?: JSX.CSSProperties;
    },
) {
  const [, others] = splitProps(props, ["hint"]);

  const [awaited] = createResource(async () => {
    const text = await later(props.hint);
    return { text };
  });

  return (
    <Suspense>
      <Show when={awaited()}>
        {(resolved) => {
          const { text } = resolved();

          return <input type="button" value={text} {...others} />;
        }}
      </Show>
    </Suspense>
  );
}
