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
  const alias = useSignal("");
  const seats = useSignal<number | string>("");
  const label = useSignal("");
  const code = useSignal("");
  const limit = useSignal(1);
  const owner = useSignal("");
  const edits = useSignal(0);

  const aliasControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(aliasControl.value, track(alias), { trim: true });
  });
  const seatsControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(seatsControl.value, track(seats), { number: true });
  });
  const labelControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(labelControl.value, track(label), { lazy: true });
  });
  const codeControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(codeControl.value, track(code), { lazy: true });
  });
  const limitControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(limitControl.value, track(limit), { lazy: true, number: true });
  });
  const ownerControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(ownerControl.value, track(owner), { lazy: true });
  });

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
              $((_, element) => {
                aliasControl.value = element;
                return (alias.value = modelText.read(element, { trim: true }));
              }),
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
              $((_, element) => {
                seatsControl.value = element;
                return (seats.value = modelText.read(element, { number: true }));
              }),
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
              $((_, element) => {
                labelControl.value = element;
                return (label.value = modelText.read(element, { lazy: true }));
              }),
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
      </div>
      <div>
        <label>
          Limit
          <input
            type="number"
            ref={limitInput}
            value={modelText.shown(limitInput.value, currentLimit, { lazy: true, number: true })}
            onChange$={[
              $((_, element) => {
                limitControl.value = element;
                return (limit.value = modelText.read(element, { lazy: true, number: true }));
              }),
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
            onChange$={(_, element) => {
              ownerControl.value = element;
              return (owner.value = modelText.read(element, { lazy: true }));
            }}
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
