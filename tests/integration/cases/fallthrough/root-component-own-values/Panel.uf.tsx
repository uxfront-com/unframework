import { ref } from "@uxfront/unframework";

import Accent from "./Accent.uf.tsx";
import type { Tone } from "./tone";
import Wrap from "./Wrap.uf.tsx";

export default function Panel() {
  const override = ref<Tone | undefined>(undefined);
  const log = ref("");
  return (
    <section aria-label="Panel">
      <Accent
        text="Four"
        tone={override.value}
        onPressed={() => (log.value = log.value + "pressed ")}
        onClick={(count) => (log.value = log.value + String(count))}
      />
      <Accent text="Five" />
      <Wrap text="Six" />
      <Wrap
        text="Seven"
        tone={override.value}
        onPressed={() => (log.value = log.value + "pressed ")}
        onClick={(count) => (log.value = log.value + String(count))}
      />
      <button type="button" onClick={() => (override.value = "soft")}>
        Soften
      </button>
      <p>Log: {log.value}</p>
    </section>
  );
}
