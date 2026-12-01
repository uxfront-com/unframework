import { ref } from "@uxfront/unframework";

import Launch from "./Launch.uf.tsx";
import Primary from "./Primary.uf.tsx";

export default function Toolbar() {
  const one = ref("ready");
  const two = ref("ready");
  const got = ref(0);
  function reset() {
    one.value = "reset";
    two.value = "reset";
  }
  return (
    <div role="toolbar" aria-label="Actions">
      <Primary
        text="One"
        tone="loud"
        v-model:value={one.value}
        onClick={(count) => (got.value = count)}
      />
      <Launch
        text="Two"
        tone="loud"
        v-model:value={two.value}
        onClick={(count) => (got.value = count + 1)}
      />
      <Primary text="Three" />
      <p>
        Got {got.value}, one {one.value}, two {two.value}
      </p>
      <button type="button" onClick={reset}>
        Reset
      </button>
    </div>
  );
}
