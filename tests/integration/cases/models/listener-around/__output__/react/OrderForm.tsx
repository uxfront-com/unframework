import { fromSelect } from "./_unframework/fromSelect";
import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type OrderFormAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function OrderForm({ className, style, ...attributes }: OrderFormAttributes) {
  const [plain, setPlain] = useState("");
  const plainRef = useRef(plain);
  const [trimmed, setTrimmed] = useState("");
  const trimmedRef = useRef(trimmed);
  const [number, setNumber] = useState<string | number>("");
  const numberRef = useRef(number);
  const [notes, setNotes] = useState("");
  const notesRef = useRef(notes);
  const [lazy, setLazy] = useState("");
  const lazyRef = useRef(lazy);
  const [size, setSize] = useState("a");
  const sizeRef = useRef(size);
  const [agreed, setAgreed] = useState(false);
  const agreedRef = useRef(agreed);
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  const [lazyField, setLazyDraft] = useModelDraft(lazy);

  const [divChange] = useState(() => () => {
    record(`lazy ${lazyRef.current}`);
    lazyRef.current = "";
    setLazy(lazyRef.current);
  });

  const [divListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        if (!fromSelect(event)) divChange();
      }),
  );

  const [divChange_1] = useState(() => () => {
    record(`size ${sizeRef.current}`);
    sizeRef.current = "a";
    setSize(sizeRef.current);
  });

  const [divListeners_1] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        if (!fromSelect(event)) divChange_1();
      }),
  );

  const [divChange_2] = useState(() => () => {
    record(`agreed ${agreedRef.current}`);
    agreedRef.current = false;
    setAgreed(agreedRef.current);
  });

  const [divListeners_2] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        if (!fromSelect(event)) divChange_2();
      }),
  );

  const [lazyListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        lazyRef.current = (event.currentTarget as HTMLInputElement).value;
        setLazy(lazyRef.current);
        setLazyDraft(null);
      }),
  );

  const [notesCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
  });

  const trimmedField = useModelText(
    trimmed,
    (value) => {
      trimmedRef.current = value;
      setTrimmed(trimmedRef.current);
    },
    { trim: true, owned: true },
  );
  const numberField = useModelText(
    number,
    (value) => {
      numberRef.current = value;
      setNumber(numberRef.current);
    },
    { number: true, owned: true },
  );

  return (
    <section aria-label="Order" className={className} style={style} {...attributes}>
      <div
        onInput={() => {
          record(`plain ${plainRef.current}`);
          plainRef.current = "";
          setPlain(plainRef.current);
        }}
      >
        <input
          type="text"
          aria-label="Plain"
          value={plain}
          onInput={(event) => {
            plainRef.current = event.currentTarget.value;
            setPlain(plainRef.current);
          }}
        />
      </div>
      <div
        onInput={() => {
          record(`trimmed ${trimmedRef.current}`);
          trimmedRef.current = "";
          setTrimmed(trimmedRef.current);
        }}
      >
        <input type="text" aria-label="Trimmed" {...trimmedField} />
      </div>
      <div
        onInput={() => {
          record(`number ${numberRef.current}`);
          numberRef.current = "";
          setNumber(numberRef.current);
        }}
      >
        <input type="text" aria-label="Number" {...numberField} />
      </div>
      <div
        onInput={() => {
          record(`notes ${notesRef.current}`);
          notesRef.current = "";
          setNotes(notesRef.current);
        }}
      >
        <textarea
          aria-label="Notes"
          value={notes}
          onInput={(event) => {
            notesRef.current = event.currentTarget.value;
            setNotes(notesRef.current);
          }}
          ref={notesCaret}
        />
      </div>
      <div
        ref={divListeners}
        onChange={(event) => {
          if (fromSelect(event)) divChange();
        }}
      >
        <input type="text" aria-label="Lazy" {...lazyField} ref={lazyListeners} />
      </div>
      <div
        ref={divListeners_1}
        onChange={(event) => {
          if (fromSelect(event)) divChange_1();
        }}
      >
        <select
          aria-label="Size"
          value={size}
          onChange={(event) => {
            sizeRef.current = event.target.value;
            setSize(sizeRef.current);
          }}
        >
          <option value="a">a</option>
          <option value="b">b</option>
        </select>
      </div>
      <div
        ref={divListeners_2}
        onChange={(event) => {
          if (fromSelect(event)) divChange_2();
        }}
      >
        <input
          type="checkbox"
          aria-label="Agreed"
          checked={agreed}
          onChange={(event) => {
            agreedRef.current = event.target.checked;
            setAgreed(agreedRef.current);
          }}
        />
      </div>
      <output>
        [{plain}] [{trimmed}] [{number}] [{notes}] [{lazy}] [{size}] [{agreed ? "yes" : "no"}]
      </output>
      <ol aria-label="Log">
        {log.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}
