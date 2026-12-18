import Frame from "./Frame";
import PhoneField from "./PhoneField";
import { fromSelect } from "./_unframework/fromSelect";
import { listen } from "./_unframework/listen";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type OrderAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Order({ className, style, ...attributes }: OrderAttributes) {
  const [note, setNote] = useState("");
  const noteRef = useRef(note);
  const [remark, setRemark] = useState("");
  const remarkRef = useRef(remark);
  const [gift, setGift] = useState(false);
  const giftRef = useRef(gift);
  const [size, setSize] = useState("small");
  const sizeRef = useRef(size);
  const [floor, setFloor] = useState<number | string>("");
  const floorRef = useRef(floor);
  const [tag, setTag] = useState("");
  const tagRef = useRef(tag);
  const [phone, setPhone] = useState("");
  const phoneRef = useRef(phone);

  const [divChange] = useState(() => () => {
    giftRef.current = false;
    setGift(giftRef.current);
  });

  const [divListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        if (!fromSelect(event)) divChange();
      }),
  );

  const [divChange_1] = useState(() => () => {
    sizeRef.current = "small";
    setSize(sizeRef.current);
  });

  const [divListeners_1] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        if (!fromSelect(event)) divChange_1();
      }),
  );

  const floorField = useModelText(
    floor,
    (value) => {
      floorRef.current = value;
      setFloor(floorRef.current);
    },
    { number: true, owned: true },
  );
  const tagField = useModelText(
    tag,
    (value) => {
      tagRef.current = value;
      setTag(tagRef.current);
    },
    { trim: true, owned: true },
  );

  return (
    <section aria-label="Order" className={className} style={style} {...attributes}>
      <div
        onInput={() => {
          noteRef.current = "";
          setNote(noteRef.current);
        }}
      >
        <input
          type="text"
          aria-label="Note"
          value={note}
          onInput={(event) => {
            noteRef.current = event.currentTarget.value;
            setNote(noteRef.current);
          }}
        />
      </div>
      <Frame
        onEdited={() => {
          remarkRef.current = "";
          setRemark(remarkRef.current);
        }}
      >
        <input
          type="text"
          aria-label="Remark"
          value={remark}
          onInput={(event) => {
            remarkRef.current = event.currentTarget.value;
            setRemark(remarkRef.current);
          }}
        />
      </Frame>
      <div
        ref={divListeners}
        onChange={(event) => {
          if (fromSelect(event)) divChange();
        }}
      >
        <input
          type="checkbox"
          aria-label="Gift"
          checked={gift}
          onChange={(event) => {
            giftRef.current = event.target.checked;
            setGift(giftRef.current);
          }}
        />
      </div>
      <div
        ref={divListeners_1}
        onChange={(event) => {
          if (fromSelect(event)) divChange_1();
        }}
      >
        <select
          aria-label="Size"
          value={size}
          onChange={(event) => {
            sizeRef.current = event.target.value;
            setSize(sizeRef.current);
          }}
        >
          <option value="small">Small</option>
          <option value="large">Large</option>
        </select>
      </div>
      <div
        onInput={() => {
          if (Number(floorRef.current) > 10) {
            floorRef.current = 10;
            setFloor(floorRef.current);
          }
        }}
      >
        <input type="number" aria-label="Floor" {...floorField} />
      </div>
      <div
        onInput={() => {
          if (tagRef.current === "none") {
            tagRef.current = "";
            setTag(tagRef.current);
          }
        }}
      >
        <input type="text" aria-label="Tag" {...tagField} />
      </div>
      <div
        onInput={() => {
          phoneRef.current = "";
          setPhone(phoneRef.current);
        }}
      >
        <PhoneField
          number={phone}
          onNumberChange={(value) => {
            phoneRef.current = value;
            setPhone(phoneRef.current);
          }}
        />
      </div>
      <output>
        [{note}] [{remark}] [{String(gift)}] [{size}] [{phone}]
      </output>
    </section>
  );
}
