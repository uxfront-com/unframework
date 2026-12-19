import Saver from "./Saver";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type SchedulerAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Scheduler({ className, style, ...attributes }: SchedulerAttributes) {
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  return (
    <section aria-label="Scheduler" className={className} style={style} {...attributes}>
      <Saver label="Later" onSave={(label) => setTimeout(() => record(`timer ${label}`), 0)} />
      <Saver
        label="Soon"
        onSave={(label) => {
          record(`now ${label}`);
          requestAnimationFrame(() => record(`frame ${label}`));
        }}
      />
      <Saver label="Native" onClick={() => setTimeout(() => record("timer click"), 0)} />
      <Saver label="Plain" onSave={(label) => record(`plain ${label}`)} />
      <ol aria-label="Log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
