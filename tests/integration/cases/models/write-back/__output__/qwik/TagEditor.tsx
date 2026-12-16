import { modelText } from "./_unframework/modelText";
import {
  $,
  type CSSProperties,
  type ClassList,
  type PropsOf,
  component$,
  useSignal,
} from "@qwik.dev/core";

export default component$<
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const alias = useSignal("");
  const seats = useSignal<number | string>("");
  const label = useSignal("");
  const code = useSignal("");
  const limit = useSignal(1);
  const owner = useSignal("");
  const edits = useSignal(0);

  const currentAlias = alias.value;
  const aliasInput = useSignal<HTMLInputElement>();
  const currentSeats = seats.value;
  const seatsInput = useSignal<HTMLInputElement>();
  const currentLabel = label.value;
  const labelInput = useSignal<HTMLInputElement>();
  const currentCode = code.value;
  const codeInput = useSignal<HTMLInputElement>();
  const currentLimit = limit.value;
  const limitInput = useSignal<HTMLInputElement>();
  const currentOwner = owner.value;
  const ownerInput = useSignal<HTMLInputElement>();

  return (
    <section aria-label="Tag editor" class={className} style={style} {...attributes}>
      <div>
        <label>
          Alias
          <input
            type="text"
            ref={aliasInput}
            value={modelText.shown(aliasInput.value, currentAlias, { trim: true })}
            onInput$={[
              $((_, element) => (alias.value = modelText.read(element, { trim: true }))),
              $(() => {
                alias.value = "";
              }),
            ]}
          />
        </label>
      </div>
      <div>
        <label>
          Seats
          <input
            type="number"
            ref={seatsInput}
            value={modelText.shown(seatsInput.value, currentSeats, { number: true })}
            onInput$={[
              $((_, element) => (seats.value = modelText.read(element, { number: true }))),
              $(() => {
                if (Number(seats.value) > 10) seats.value = 10;
              }),
            ]}
          />
        </label>
      </div>
      <div>
        <label>
          Label
          <input
            type="text"
            ref={labelInput}
            value={modelText.shown(labelInput.value, currentLabel, { lazy: true })}
            onInput$={() => {
              edits.value = edits.value + 1;
            }}
            onChange$={[
              $((_, element) => (label.value = modelText.read(element, { lazy: true }))),
              $(() => {
                label.value = "";
              }),
            ]}
          />
        </label>
      </div>
      <div>
        <label>
          Code
          <input
            type="text"
            ref={codeInput}
            value={modelText.shown(codeInput.value, currentCode, { lazy: true })}
            onChange$={[
              $((_, element) => (code.value = modelText.read(element, { lazy: true }))),
              $(() => {
                code.value = code.value.toUpperCase();
              }),
            ]}
          />
        </label>
      </div>
      <div>
        <label>
          Limit
          <input
            type="number"
            ref={limitInput}
            value={modelText.shown(limitInput.value, currentLimit, { lazy: true, number: true })}
            onChange$={[
              $(
                (_, element) =>
                  (limit.value = modelText.read(element, { lazy: true, number: true })),
              ),
              $(() => {
                limit.value = Math.min(limit.value, 10);
              }),
            ]}
          />
        </label>
      </div>
      <div>
        <label>
          Owner
          <input
            type="text"
            ref={ownerInput}
            value={modelText.shown(ownerInput.value, currentOwner, { lazy: true })}
            onChange$={(_, element) => (owner.value = modelText.read(element, { lazy: true }))}
            onBlur$={() => {
              owner.value = "";
            }}
          />
        </label>
      </div>
      <output>
        [{alias.value}] [{seats.value}] [{label.value}] [{code.value}] [{limit.value}] [
        {owner.value}]
      </output>
      <p>Edits: {edits.value}</p>
    </section>
  );
});
