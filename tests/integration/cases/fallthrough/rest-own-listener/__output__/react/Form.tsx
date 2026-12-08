import Box from "./Box";
import Check from "./Check";
import { listen } from "./_unframework/listen";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type FormAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Form({ className, style, ...attributes }: FormAttributes) {
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  function change(name: string, event: Event) {
    const target = event.currentTarget as HTMLInputElement;
    record(`${name}: change on ${target.localName} checked=${target.checked}`);
  }

  const [checkListeners] = useState(
    () => (element: Element | null) => listen(element, "change", (event) => change("agree", event)),
  );

  const [boxListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => change("subscribe", event)),
  );

  return (
    <section aria-label="Form" className={className} style={style} {...attributes}>
      <Check
        label="Agree"
        onToggled={() => record("agree: toggled")}
        title="Agree to the terms"
        ref={checkListeners}
      />
      <Box
        label="Subscribe"
        onToggled={() => record("subscribe: toggled")}
        title="Subscribe to the newsletter"
        ref={boxListeners}
      />
      <ol aria-label="Log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
