import Accent from "./Accent";
import Wrap from "./Wrap";
import { createState } from "./_unframework/createState";
import type { Tone } from "./tone";
import type { ComponentProps, JSX } from "@solidjs/web";

export default function Panel(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [override, setOverride] = createState<Tone | undefined>(undefined);
  const [log, setLog] = createState("");

  return (
    <section aria-label="Panel" {...props}>
      <Accent
        text="Four"
        tone={override()}
        onPressed={() => setLog(log() + "pressed ")}
        onClick={(count) => setLog(log() + String(count))}
      />
      <Accent text="Five" />
      <Wrap text="Six" />
      <Wrap
        text="Seven"
        tone={override()}
        onPressed={() => setLog(log() + "pressed ")}
        onClick={(count) => setLog(log() + String(count))}
      />
      <button type="button" onClick={() => setOverride("soft")}>
        Soften
      </button>
      <p>Log: {log()}</p>
    </section>
  );
}
