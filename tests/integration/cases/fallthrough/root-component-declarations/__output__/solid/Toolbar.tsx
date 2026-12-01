import Launch from "./Launch";
import Primary from "./Primary";
import { type ComponentProps, type JSX, createSignal } from "solid-js";

export default function Toolbar(
  props: Omit<ComponentProps<"div">, "style"> & { style?: JSX.CSSProperties },
) {
  const [one, setOne] = createSignal("ready");
  const [two, setTwo] = createSignal("ready");
  const [got, setGot] = createSignal(0);

  function reset() {
    setOne("reset");
    setTwo("reset");
  }

  return (
    <div role="toolbar" aria-label="Actions" {...props}>
      <Primary
        text="One"
        tone="loud"
        value={one()}
        onValueChange={setOne}
        onClick={(count) => setGot(count)}
      />
      <Launch
        text="Two"
        tone="loud"
        value={two()}
        onValueChange={setTwo}
        onClick={(count) => setGot(count + 1)}
      />
      <Primary text="Three" />
      <p>
        Got {got()}, one {one()}, two {two()}
      </p>
      <button type="button" onClick={reset}>
        Reset
      </button>
    </div>
  );
}
