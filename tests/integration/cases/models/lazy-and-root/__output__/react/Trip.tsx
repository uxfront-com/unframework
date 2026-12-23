import Handle from "./Handle";
import Nickname from "./Nickname";
import Town from "./Town";
import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { looseToNumber } from "./_unframework/useModelText";
import { useOnce } from "./_unframework/useOnce";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type TripAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Trip({ className, style, ...attributes }: TripAttributes) {
  const [city, setCity] = useState("");
  const cityRef = useRef(city);
  const [code, setCode] = useState("");
  const codeRef = useRef(code);
  const [about, setAbout] = useState("");
  const aboutRef = useRef(about);
  const [seats, setSeats] = useState<number | string>(1);
  const seatsRef = useRef(seats);
  const [town, setTown] = useState("");
  const [handle, setHandle] = useState("");
  const handleRef = useRef(handle);
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef(log);

  function record(line: string) {
    logRef.current = [...logRef.current, line];
    setLog(logRef.current);
  }

  const changeOnce = useOnce();
  const [cityField, setCityDraft] = useModelDraft(city);
  const [codeField, setCodeDraft] = useModelDraft(code);
  const [aboutField, setAboutDraft] = useModelDraft(about);
  const [seatsField, setSeatsDraft] = useModelDraft(seats);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        cityRef.current = (event.currentTarget as HTMLInputElement).value;
        setCity(cityRef.current);
        setCityDraft(null);
        record(`city ${cityRef.current}`);
      }),
  );

  const [inputListeners_1] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        codeRef.current = (event.currentTarget as HTMLInputElement).value;
        setCode(codeRef.current);
        setCodeDraft(null);
        codeRef.current = codeRef.current.toUpperCase();
        setCode(codeRef.current);
      }),
  );

  const [textareaListeners] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
    const stop = listen(element, "change", (event) => {
      aboutRef.current = (event.currentTarget as HTMLTextAreaElement).value;
      setAbout(aboutRef.current);
      setAboutDraft(null);
      if (changeOnce(event)) {
        record(`first about ${aboutRef.current}`);
      }
      record(`about ${aboutRef.current}`);
    });
    return () => {
      stop();
    };
  });

  const [inputListeners_2] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        seatsRef.current = looseToNumber(
          (event.currentTarget as HTMLInputElement).value,
        ) as typeof seats;
        setSeats(seatsRef.current);
        setSeatsDraft(null);
        record(`seats ${Number(seatsRef.current) + 1}`);
      }),
  );

  return (
    <section aria-label="Trip" className={className} style={style} {...attributes}>
      <label>
        City
        <input type="text" {...cityField} ref={inputListeners} />
      </label>
      <label>
        Code
        <input type="text" {...codeField} ref={inputListeners_1} />
      </label>
      <label>
        About
        <textarea {...aboutField} ref={textareaListeners} />
      </label>
      <label>
        Seats
        <input type="number" {...seatsField} ref={inputListeners_2} />
      </label>
      <Town town={town} onTownChange={setTown} onHeard={record} />
      <Nickname onHeard={record} onInput={() => record("consumer")} />
      <Handle
        handle={handle}
        onHandleChange={(value) => {
          handleRef.current = value;
          setHandle(handleRef.current);
        }}
        onInput={() => record(`handle ${handleRef.current}`)}
      />
      <output>
        {city}, {code}, {about}, {seats}, {town}, {handle}
      </output>
      <ol aria-label="Log">
        {log.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}
