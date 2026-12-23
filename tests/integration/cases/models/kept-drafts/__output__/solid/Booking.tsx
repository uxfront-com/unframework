import Alias from "./Alias";
import { modelText } from "./_unframework/modelText";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";
import { isServer } from "solid-js/web";

export default function Booking(
  props: Omit<ComponentProps<"form">, "style"> & { style?: JSX.CSSProperties },
) {
  const [keys, setKeys] = createSignal(0);
  const [city, setCity] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [guest, setGuest] = createSignal("");
  const [nights, setNights] = createSignal<number | string>(0);
  const [alias, setAlias] = createSignal("");
  const [team, setTeam] = createSignal("Core");

  return (
    <form aria-label="Booking" {...props}>
      <label>
        City{" "}
        <input
          type="text"
          value={untrack(city)}
          ref={modelText(city, setCity, { lazy: true })}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <label>
        Notes{" "}
        <textarea
          value={isServer ? undefined : untrack(notes)}
          children={isServer ? notes() : undefined}
          ref={(field) => {
            modelText(notes, setNotes, { lazy: true })(field);
            textCaret(field);
          }}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <label>
        Guest{" "}
        <input
          type="text"
          value={untrack(guest)}
          ref={modelText(guest, setGuest, { trim: true })}
          data-keys={keys()}
          onKeyUp={() => setKeys(keys() + 1)}
        />
      </label>
      <label>
        Nights{" "}
        <input
          type="text"
          value={untrack(nights)}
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
