import Launch from "./Launch";
import Primary from "./Primary";
import { createState } from "./_unframework/createState";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Toolbar(
  props: Omit<ComponentProps<"div">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [one, setOne] = createState("ready");
  const [two, setTwo] = createState("ready");
  const [got, setGot] = createState(0);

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
