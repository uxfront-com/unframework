import Launch from "./Launch";
import Primary from "./Primary";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"div">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const one = useSignal("ready");
  const two = useSignal("ready");
  const got = useSignal(0);

  const reset = $(() => {
    one.value = "reset";
    two.value = "reset";
  });

  return (
    <div role="toolbar" aria-label="Actions" class={className} style={style} {...attributes}>
      <Primary
        text="One"
        tone="loud"
        value={one.value}
        onValueChange$={(value) => (one.value = value)}
        onClick$={(count) => (got.value = count)}
      />
      <Launch
        text="Two"
        tone="loud"
        value={two.value}
        onValueChange$={(value) => (two.value = value)}
        onClick$={(count) => (got.value = count + 1)}
      />
      <Primary text="Three" />
      <p>
        Got {got.value}, one {one.value}, two {two.value}
      </p>
      <button type="button" onClick$={reset}>
        Reset
      </button>
    </div>
  );
});
