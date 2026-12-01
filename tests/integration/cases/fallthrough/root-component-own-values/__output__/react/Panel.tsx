import Accent from "./Accent";
import Wrap from "./Wrap";
import type { Tone } from "./tone";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type PanelAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Panel({ className, style, ...attributes }: PanelAttributes) {
  const [override, setOverride] = useState<Tone | undefined>(undefined);
  const overrideRef = useRef(override);
  const [log, setLog] = useState("");
  const logRef = useRef(log);

  return (
    <section aria-label="Panel" className={className} style={style} {...attributes}>
      <Accent
        text="Four"
        tone={override}
        onPressed={() => {
          logRef.current = logRef.current + "pressed ";
          setLog(logRef.current);
        }}
        onClick={(count) => {
          logRef.current = logRef.current + String(count);
          setLog(logRef.current);
        }}
      />
      <Accent text="Five" />
      <Wrap text="Six" />
      <Wrap
        text="Seven"
        tone={override}
        onPressed={() => {
          logRef.current = logRef.current + "pressed ";
          setLog(logRef.current);
        }}
        onClick={(count) => {
          logRef.current = logRef.current + String(count);
          setLog(logRef.current);
        }}
      />
      <button
        type="button"
        onClick={() => {
          overrideRef.current = "soft";
          setOverride(overrideRef.current);
        }}
      >
        Soften
      </button>
      <p>Log: {log}</p>
    </section>
  );
}
