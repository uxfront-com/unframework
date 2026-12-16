import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { looseToNumber, useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type TagEditorAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function TagEditor({ className, style, ...attributes }: TagEditorAttributes) {
  const [alias, setAlias] = useState("");
  const aliasRef = useRef(alias);
  const [seats, setSeats] = useState<number | string>("");
  const seatsRef = useRef(seats);
  const [label, setLabel] = useState("");
  const labelRef = useRef(label);
  const [code, setCode] = useState("");
  const codeRef = useRef(code);
  const [limit, setLimit] = useState(1);
  const limitRef = useRef(limit);
  const [owner, setOwner] = useState("");
  const ownerRef = useRef(owner);
  const [edits, setEdits] = useState(0);
  const editsRef = useRef(edits);
  const [labelField, setLabelDraft] = useModelDraft(label);
  const [codeField, setCodeDraft] = useModelDraft(code);
  const [limitField, setLimitDraft] = useModelDraft(limit);

  const [inputListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        labelRef.current = (event.currentTarget as HTMLInputElement).value;
        setLabel(labelRef.current);
        setLabelDraft(null);
        labelRef.current = "";
        setLabel(labelRef.current);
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

  const [inputListeners_2] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        limitRef.current = looseToNumber(
          (event.currentTarget as HTMLInputElement).value,
        ) as typeof limit;
        setLimit(limitRef.current);
        setLimitDraft(null);
        limitRef.current = Math.min(limitRef.current, 10);
        setLimit(limitRef.current);
      }),
  );

  const aliasField = useModelText(
    alias,
    (value) => {
      aliasRef.current = value;
      setAlias(aliasRef.current);
    },
    { trim: true },
  );
  const seatsField = useModelText(
    seats,
    (value) => {
      seatsRef.current = value;
      setSeats(seatsRef.current);
    },
    { number: true },
  );
  const ownerField = useModelText(
    owner,
    (value) => {
      ownerRef.current = value;
      setOwner(ownerRef.current);
    },
    { lazy: true },
  );

  return (
    <section aria-label="Tag editor" className={className} style={style} {...attributes}>
      <div>
        <label>
          Alias
          <input
            type="text"
            value={aliasField.value}
            onFocus={aliasField.onFocus}
            onBlur={aliasField.onBlur}
            onChange={(event) => {
              const show = aliasField.onChange(event);
              aliasRef.current = "";
              setAlias(aliasRef.current);
              show(aliasRef.current);
            }}
          />
        </label>
      </div>
      <div>
        <label>
          Seats
          <input
            type="number"
            value={seatsField.value}
            onFocus={seatsField.onFocus}
            onBlur={seatsField.onBlur}
            onChange={(event) => {
              const show = seatsField.onChange(event);
              if (Number(seatsRef.current) > 10) {
                seatsRef.current = 10;
                setSeats(seatsRef.current);
              }
              show(seatsRef.current);
            }}
          />
        </label>
      </div>
      <div>
        <label>
          Label
          <input
            type="text"
            value={labelField.value}
            onChange={(event) => {
              labelField.onChange(event);
              editsRef.current = editsRef.current + 1;
              setEdits(editsRef.current);
            }}
            ref={inputListeners}
          />
        </label>
      </div>
      <div>
        <label>
          Code
          <input type="text" {...codeField} ref={inputListeners_1} />
        </label>
      </div>
      <div>
        <label>
          Limit
          <input type="number" {...limitField} ref={inputListeners_2} />
        </label>
      </div>
      <div>
        <label>
          Owner
          <input
            type="text"
            value={ownerField.value}
            onChange={ownerField.onChange}
            onFocus={ownerField.onFocus}
            onBlur={() => {
              const show = ownerField.onBlur();
              ownerRef.current = "";
              setOwner(ownerRef.current);
              show(ownerRef.current);
            }}
          />
        </label>
      </div>
      <output>
        [{alias}] [{seats}] [{label}] [{code}] [{limit}] [{owner}]
      </output>
      <p>Edits: {edits}</p>
    </section>
  );
}
