import Box from "./Box";
import { fromSelect } from "./_unframework/fromSelect";
import { listen } from "./_unframework/listen";
import { useOnce } from "./_unframework/useOnce";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type OrderAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Order({ className, style, ...attributes }: OrderAttributes) {
  const [agreed, setAgreed] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  const changeOnce = useOnce();

  const [choicesChange] = useState(() => () => record("form change"));

  const [choicesListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        if (!fromSelect(event)) choicesChange();
      }),
  );

  const [aListeners] = useState(
    () => (element: Element | null) => listen(element, "change", () => record("a own")),
  );

  const [bListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        record("b one");
        if (changeOnce(event)) {
          record("b once");
        }
      }),
  );

  return (
    <section aria-label="Order" className={className} style={style} {...attributes}>
      <form
        aria-label="Choices"
        ref={choicesListeners}
        onChange={(event) => {
          if (fromSelect(event)) choicesChange();
        }}
      >
        <input
          type="checkbox"
          aria-label="A"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          ref={aListeners}
        />
        <input type="checkbox" aria-label="B" ref={bListeners} />
        <Box
          label="C"
          onPress={() => record("c own")}
          onClick={(event) => event.preventDefault()}
        />
      </form>
      <ol aria-label="Log">
        {log.map((entry, index) => (
          <li key={index}>{entry}</li>
        ))}
      </ol>
    </section>
  );
}
