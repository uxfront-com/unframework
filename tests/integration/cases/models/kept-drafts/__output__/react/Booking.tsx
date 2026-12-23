import Alias from "./Alias";
import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type BookingAttributes = Omit<ComponentPropsWithRef<"form">, "children">;

export default function Booking({ className, style, ...attributes }: BookingAttributes) {
  const [keys, setKeys] = useState(0);
  const keysRef = useRef(keys);
  const [city, setCity] = useState("");
  const cityRef = useRef(city);
  const [notes, setNotes] = useState("");
  const [guest, setGuest] = useState("");
  const [nights, setNights] = useState<number | string>(0);
  const [alias, setAlias] = useState("");
  const aliasRef = useRef(alias);
  const [team, setTeam] = useState("Core");
  const [cityField, setCityDraft] = useModelDraft(city);
  const [notesField, setNotesDraft] = useModelDraft(notes);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        cityRef.current = (event.currentTarget as HTMLInputElement).value;
        setCity(cityRef.current);
        setCityDraft(null);
      }),
  );

  const [textareaListeners] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
    const stop = listen(element, "change", (event) => {
      setNotes((event.currentTarget as HTMLTextAreaElement).value);
      setNotesDraft(null);
    });
    return () => {
      stop();
    };
  });

  const guestField = useModelText(guest, setGuest, { trim: true });
  const nightsField = useModelText(nights, setNights, { number: true });

  return (
    <form aria-label="Booking" className={className} style={style} {...attributes}>
      <label>
        City{" "}
        <input
          type="text"
          {...cityField}
          ref={inputListeners}
          data-keys={keys}
          onKeyUp={() => {
            keysRef.current += 1;
            setKeys(keysRef.current);
          }}
        />
      </label>
      <label>
        Notes{" "}
        <textarea
          {...notesField}
          ref={textareaListeners}
          data-keys={keys}
          onKeyUp={() => {
            keysRef.current += 1;
            setKeys(keysRef.current);
          }}
        />
      </label>
      <label>
        Guest{" "}
        <input
          type="text"
          {...guestField}
          data-keys={keys}
          onKeyUp={() => {
            keysRef.current += 1;
            setKeys(keysRef.current);
          }}
        />
      </label>
      <label>
        Nights{" "}
        <input
          type="text"
          {...nightsField}
          data-keys={keys}
          onKeyUp={() => {
            keysRef.current += 1;
            setKeys(keysRef.current);
          }}
        />
      </label>
      <Alias
        value={alias}
        onValueChange={(value) => {
          aliasRef.current = value;
          setAlias(aliasRef.current);
        }}
        aria-label="Alias"
        data-keys={keys}
        onKeyUp={() => {
          keysRef.current += 1;
          setKeys(keysRef.current);
        }}
      />
      <Alias value={team} onValueChange={setTeam} aria-label="Team" data-keys={keys} />
      <button
        type="button"
        onClick={() => {
          cityRef.current = "Porto";
          setCity(cityRef.current);
          aliasRef.current = "Ada";
          setAlias(aliasRef.current);
        }}
      >
        Suggest
      </button>
      <output>
        [{city}] [{notes}] [{guest}] [{nights}] [{alias}] {keys}
      </output>
    </form>
  );
}
