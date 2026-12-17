import Handle from "./Handle";
import Nickname from "./Nickname";
import Town from "./Town";
import { modelText } from "./_unframework/modelText";
import { showModel } from "./_unframework/showModel";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
  useTask$,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const city = useSignal("");
  const code = useSignal("");
  const about = useSignal("");
  const seats = useSignal(1);
  const town = useSignal("");
  const handle = useSignal("");
  const log = useSignal<string[]>([]);

  const record = $((line: string) => {
    log.value = [...log.value, line];
  });

  const codeControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(codeControl.value, track(code), { lazy: true });
  });

  const currentCity = city.value;
  const cityInput = useSignal<HTMLInputElement>();
  const currentCode = code.value;
  const codeInput = useSignal<HTMLInputElement>();
  const currentAbout = about.value;
  const aboutTextarea = useSignal<HTMLTextAreaElement>();
  const currentSeats = seats.value;
  const seatsInput = useSignal<HTMLInputElement>();

  return (
    <section aria-label="Trip" class={className} style={style} {...attributes}>
      <label>
        City
        <input
          type="text"
          ref={cityInput}
          value={modelText.shown(cityInput.value, currentCity, { lazy: true })}
          onChange$={[
            $((_, element) => (city.value = modelText.read(element, { lazy: true }))),
            $(() => record(`city ${city.value}`)),
          ]}
        />
      </label>
      <label>
        Code
        <input
          type="text"
          ref={codeInput}
          value={modelText.shown(codeInput.value, currentCode, { lazy: true })}
          onChange$={[
            $((_, element) => {
              codeControl.value = element;
              return (code.value = modelText.read(element, { lazy: true }));
            }),
            $(() => {
              code.value = code.value.toUpperCase();
            }),
          ]}
        />
      </label>
      <label>
        About
        <textarea
          ref={aboutTextarea}
          value={modelText.shown(aboutTextarea.value, currentAbout, { lazy: true })}
          onChange$={[
            $((_, element) => (about.value = modelText.read(element, { lazy: true }))),
            $((_: Event, element: Element) => {
              if (!onceChange.has(element)) {
                onceChange.add(element);
                const line: string = `first about ${about.value}`;
                log.value = [...log.value, line];
              }
              {
                const line: string = `about ${about.value}`;
                log.value = [...log.value, line];
              }
            }),
          ]}
        />
      </label>
      <label>
        Seats
        <input
          type="number"
          ref={seatsInput}
          value={modelText.shown(seatsInput.value, currentSeats, { lazy: true, number: true })}
          onChange$={[
            $(
              (_, element) => (seats.value = modelText.read(element, { lazy: true, number: true })),
            ),
            $(() => record(`seats ${seats.value + 1}`)),
          ]}
        />
      </label>
      <Town town={town.value} onTownChange$={(value) => (town.value = value)} onHeard$={record} />
      <Nickname onHeard$={record} onInput$={() => record("consumer")} />
      <Handle
        handle={handle.value}
        onHandleChange$={(value) => (handle.value = value)}
        onInput$={() => record(`handle ${handle.value}`)}
      />
      <output>
        {city.value}, {code.value}, {about.value}, {seats.value}, {town.value}, {handle.value}
      </output>
      <ol aria-label="Log">
        {log.value.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
});

// The elements each `once` listener ran for: Qwik's listeners have no `once` option.
const onceChange = new WeakSet<Element>();
