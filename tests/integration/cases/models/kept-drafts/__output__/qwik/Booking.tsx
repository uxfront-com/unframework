import Alias from "./Alias";
import { modelText } from "./_unframework/modelText";
import { showModel } from "./_unframework/showModel";
import {
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
  useTask$,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"form">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const keys = useSignal(0);
  const city = useSignal("");
  const notes = useSignal("");
  const guest = useSignal("");
  const nights = useSignal<number | string>(0);
  const alias = useSignal("");
  const team = useSignal("Core");

  const cityControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(cityControl.value, track(city), { lazy: true });
  });

  const currentCity = city.value;
  const cityInput = useSignal<HTMLInputElement>();
  const currentNotes = notes.value;
  const notesTextarea = useSignal<HTMLTextAreaElement>();
  const currentGuest = guest.value;
  const guestInput = useSignal<HTMLInputElement>();
  const currentNights = nights.value;
  const nightsInput = useSignal<HTMLInputElement>();

  return (
    <form aria-label="Booking" class={className} style={style} {...attributes}>
      <label>
        City{" "}
        <input
          type="text"
          ref={cityInput}
          value={modelText.shown(cityInput.value, currentCity, { lazy: true })}
          onChange$={(_, element) => {
            cityControl.value = element;
            return (city.value = modelText.read(element, { lazy: true }));
          }}
          data-keys={keys.value}
          onKeyUp$={() => (keys.value += 1)}
        />
      </label>
      <label>
        Notes{" "}
        <textarea
          ref={notesTextarea}
          value={modelText.shown(notesTextarea.value, currentNotes, { lazy: true })}
          onChange$={(_, element) => (notes.value = modelText.read(element, { lazy: true }))}
          data-keys={keys.value}
          onKeyUp$={() => (keys.value += 1)}
        />
      </label>
      <label>
        Guest{" "}
        <input
          type="text"
          ref={guestInput}
          value={modelText.shown(guestInput.value, currentGuest, { trim: true })}
          onInput$={(_, element) => (guest.value = modelText.read(element, { trim: true }))}
          data-keys={keys.value}
          onKeyUp$={() => (keys.value += 1)}
        />
      </label>
      <label>
        Nights{" "}
        <input
          type="text"
          ref={nightsInput}
          value={modelText.shown(nightsInput.value, currentNights, { number: true })}
          onInput$={(_, element) => (nights.value = modelText.read(element, { number: true }))}
          data-keys={keys.value}
          onKeyUp$={() => (keys.value += 1)}
        />
      </label>
      <Alias
        aria-label="Alias"
        value={alias.value}
        onValueChange$={(value) => (alias.value = value)}
        data-keys={keys.value}
        onKeyUp$={() => (keys.value += 1)}
      />
      <Alias
        aria-label="Team"
        value={team.value}
        onValueChange$={(value) => (team.value = value)}
        data-keys={keys.value}
      />
      <button
        type="button"
        onClick$={() => {
          city.value = "Porto";
          alias.value = "Ada";
        }}
      >
        Suggest
      </button>
      <output>
        [{city.value}] [{notes.value}] [{guest.value}] [{nights.value}] [{alias.value}] {keys.value}
      </output>
    </form>
  );
});
