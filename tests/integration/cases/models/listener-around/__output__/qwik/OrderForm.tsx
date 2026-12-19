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
  const plain = useSignal("");
  const trimmed = useSignal("");
  const number = useSignal<string | number>("");
  const notes = useSignal("");
  const lazy = useSignal("");
  const size = useSignal("a");
  const agreed = useSignal(false);
  const log = useSignal<string[]>([]);

  const record = $((line: string) => {
    log.value = [...log.value, line];
  });

  const plainControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(plainControl.value, track(plain));
  });
  const trimmedControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(trimmedControl.value, track(trimmed), { trim: true });
  });
  const numberControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(numberControl.value, track(number), { number: true });
  });
  const notesControl = useSignal<HTMLTextAreaElement>();
  useTask$(({ track }) => {
    showModel(notesControl.value, track(notes));
  });
  const lazyControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(lazyControl.value, track(lazy), { lazy: true });
  });
  const sizeControl = useSignal<HTMLSelectElement>();
  useTask$(({ track }) => {
    showModel(sizeControl.value, track(size));
  });
  const agreedControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(agreedControl.value, track(agreed));
  });

  const currentPlain = plain.value;
  const currentTrimmed = trimmed.value;
  const trimmedInput = useSignal<HTMLInputElement>();
  const currentNumber = number.value;
  const numberInput = useSignal<HTMLInputElement>();
  const currentNotes = notes.value;
  const currentLazy = lazy.value;
  const lazyInput = useSignal<HTMLInputElement>();
  const currentSize = size.value;
  const currentAgreed = agreed.value;

  return (
    <section aria-label="Order" class={className} style={style} {...attributes}>
      <div
        onInput$={async () => {
          await record(`plain ${plain.value}`);
          plain.value = "";
        }}
      >
        <input
          type="text"
          aria-label="Plain"
          value={currentPlain}
          onInput$={(_, element) => {
            plainControl.value = element;
            return (plain.value = element.value);
          }}
        />
      </div>
      <div
        onInput$={async () => {
          await record(`trimmed ${trimmed.value}`);
          trimmed.value = "";
        }}
      >
        <input
          type="text"
          aria-label="Trimmed"
          ref={trimmedInput}
          value={modelText.shown(trimmedInput.value, currentTrimmed, { trim: true })}
          onInput$={(_, element) => {
            trimmedControl.value = element;
            return (trimmed.value = modelText.read(element, { trim: true }));
          }}
        />
      </div>
      <div
        onInput$={async () => {
          await record(`number ${number.value}`);
          number.value = "";
        }}
      >
        <input
          type="text"
          aria-label="Number"
          ref={numberInput}
          value={modelText.shown(numberInput.value, currentNumber, { number: true })}
          onInput$={(_, element) => {
            numberControl.value = element;
            return (number.value = modelText.read(element, { number: true }));
          }}
        />
      </div>
      <div
        onInput$={async () => {
          await record(`notes ${notes.value}`);
          notes.value = "";
        }}
      >
        <textarea
          aria-label="Notes"
          value={currentNotes}
          onInput$={(_, element) => {
            notesControl.value = element;
            return (notes.value = element.value);
          }}
        />
      </div>
      <div
        onChange$={async () => {
          await record(`lazy ${lazy.value}`);
          lazy.value = "";
        }}
      >
        <input
          type="text"
          aria-label="Lazy"
          ref={lazyInput}
          value={modelText.shown(lazyInput.value, currentLazy, { lazy: true })}
          onChange$={(_, element) => {
            lazyControl.value = element;
            return (lazy.value = modelText.read(element, { lazy: true }));
          }}
        />
      </div>
      <div
        onChange$={async () => {
          await record(`size ${size.value}`);
          size.value = "a";
        }}
      >
        <select
          aria-label="Size"
          onChange$={(_, element) => {
            sizeControl.value = element;
            return (size.value = element.value);
          }}
        >
          <option selected={currentSize === "a"} value="a">
            a
          </option>
          <option selected={currentSize === "b"} value="b">
            b
          </option>
        </select>
      </div>
      <div
        onChange$={async () => {
          await record(`agreed ${agreed.value}`);
          agreed.value = false;
        }}
      >
        <input
          type="checkbox"
          aria-label="Agreed"
          checked={currentAgreed}
          onChange$={(_, element) => {
            agreedControl.value = element;
            return (agreed.value = element.checked);
          }}
        />
      </div>
      <output>
        [{plain.value}] [{trimmed.value}] [{number.value}] [{notes.value}] [{lazy.value}] [
        {size.value}] [{agreed.value ? "yes" : "no"}]
      </output>
      <ol aria-label="Log">
        {log.value.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
});
