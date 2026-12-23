import Alias from "./Alias";
import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Booking(
  props: Omit<ComponentProps<"form">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [keys, setKeys] = createState(0);
  const [city, setCity] = createState("");
  const [notes, setNotes] = createState("");
  const [guest, setGuest] = createState("");
  const [nights, setNights] = createState<number | string>(0);
  const [alias, setAlias] = createState("");
  const [team, setTeam] = createState("Core");

  return (
    <form aria-label="Booking" {...props}>
      <label>
        City{" "}
        <input
          type="text"
          value={/* @static */ untrack(city)}
          ref={modelText(city, setCity, { lazy: true })}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <label>
        Notes{" "}
        <textarea
          value={/* @static */ untrack(notes)}
          ref={[modelText(notes, setNotes, { lazy: true }), textCaret]}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <label>
        Guest{" "}
        <input
          type="text"
          value={/* @static */ untrack(guest)}
          ref={modelText(guest, setGuest, { trim: true })}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <label>
        Nights{" "}
        <input
          type="text"
          value={/* @static */ untrack(nights)}
          ref={modelText(nights, setNights, { number: true })}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <Alias
        aria-label="Alias"
        value={alias()}
        onValueChange={setAlias}
        data-keys={keys()}
        onKeyUp={() => setKeys(keys() + 1)}
      />
      <Alias aria-label="Team" value={team()} onValueChange={setTeam} data-keys={keys()} />
      <button
        type="button"
        onClick={() => {
          setCity("Porto");
          setAlias("Ada");
        }}
      >
        Suggest
      </button>
      <output>
        [{city()}] [{notes()}] [{guest()}] [{nights()}] [{alias()}] {keys()}
      </output>
    </form>
  );
}

/** Puts a field's caret after its text, as setting the text of an empty field leaves it. */
function textCaret(field: HTMLTextAreaElement) {
  const text = field.value;
  field.value = "";
  field.value = text;
}
