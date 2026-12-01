import Accent from "./Accent";
import type { Tone } from "./tone";
import { type ComponentProps, type JSX, createSignal } from "solid-js";

export default function Panel(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [override, setOverride] = createSignal<Tone | undefined>(undefined);
  const [log, setLog] = createSignal("");

  return (
    <section aria-label="Panel" {...props}>
      <Accent
        text="Four"
        tone={override()}
        onPressed={() => setLog(log() + "pressed ")}
        onClick={(count) => setLog(log() + String(count))}
      />
      <Accent text="Five" />
      <button type="button" onClick={() => setOverride("soft")}>
        Soften
      </button>
      <p>Log: {log()}</p>
    </section>
  );
}
