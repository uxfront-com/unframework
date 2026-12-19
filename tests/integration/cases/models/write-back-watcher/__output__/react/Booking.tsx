import { listen } from "./_unframework/listen";
import { useModelDraft } from "./_unframework/useModelDraft";
import { useModelText } from "./_unframework/useModelText";
import { type ComponentPropsWithRef, useEffect, useEffectEvent, useRef, useState } from "react";

export type BookingAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Booking({ className, style, ...attributes }: BookingAttributes) {
  const [note, setNote] = useState("");
  const noteRef = useRef(note);
  const [voucher, setVoucher] = useState("");
  const voucherRef = useRef(voucher);
  const [comment, setComment] = useState("");
  const commentRef = useRef(comment);
  const [code, setCode] = useState("");
  const codeRef = useRef(code);
  const [seat, setSeat] = useState("aisle");
  const seatRef = useRef(seat);
  const [extras, setExtras] = useState<string[]>(["tea"]);
  const extrasRef = useRef(extras);
  const [floor, setFloor] = useState<number | string>("");
  const floorRef = useRef(floor);
  const [tag, setTag] = useState("");
  const tagRef = useRef(tag);

  const previousNote = useRef(note);
  const onNoteChange = useEffectEvent(() => {
    noteRef.current = "";
    setNote(noteRef.current);
  });
  useEffect(() => {
    const previous = previousNote.current;
    if (Object.is(previous, note)) return;
    previousNote.current = note;
    onNoteChange();
  }, [note]);

  const previousComment = useRef(comment);
  const onCommentChange = useEffectEvent(() => {
    commentRef.current = "";
    setComment(commentRef.current);
  });
  useEffect(() => {
    const previous = previousComment.current;
    if (Object.is(previous, comment)) return;
    previousComment.current = comment;
    onCommentChange();
  }, [comment]);

  const previousCode = useRef(code);
  const onCodeChange = useEffectEvent(() => {
    codeRef.current = "";
    setCode(codeRef.current);
  });
  useEffect(() => {
    const previous = previousCode.current;
    if (Object.is(previous, code)) return;
    previousCode.current = code;
    onCodeChange();
  }, [code]);

  const previousSeat = useRef(seat);
  const onSeatChange = useEffectEvent(() => {
    seatRef.current = "aisle";
    setSeat(seatRef.current);
  });
  useEffect(() => {
    const previous = previousSeat.current;
    if (Object.is(previous, seat)) return;
    previousSeat.current = seat;
    onSeatChange();
  }, [seat]);

  const previousExtras = useRef(extras);
  const onExtrasChange = useEffectEvent(() => {
    if (extrasRef.current.length !== 1) {
      extrasRef.current = ["tea"];
      setExtras(extrasRef.current);
    }
  });
  useEffect(() => {
    const previous = previousExtras.current;
    if (Object.is(previous, extras)) return;
    previousExtras.current = extras;
    onExtrasChange();
  }, [extras]);

  const previousFloor = useRef(floor);
  const onFloorChange = useEffectEvent(() => {
    if (Number(floorRef.current) > 10) {
      floorRef.current = 10;
      setFloor(floorRef.current);
    }
  });
  useEffect(() => {
    const previous = previousFloor.current;
    if (Object.is(previous, floor)) return;
    previousFloor.current = floor;
    onFloorChange();
  }, [floor]);

  const previousTag = useRef(tag);
  const onTagChange = useEffectEvent(() => {
    if (tagRef.current === "none") {
      tagRef.current = "";
      setTag(tagRef.current);
    }
  });
  useEffect(() => {
    const previous = previousTag.current;
    if (Object.is(previous, tag)) return;
    previousTag.current = tag;
    onTagChange();
  }, [tag]);

  async function refuseVoucher() {
    await Promise.resolve();
    voucherRef.current = "";
    setVoucher(voucherRef.current);
  }

  const [codeField, setCodeDraft] = useModelDraft(code);

  const [codeListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", (event) => {
        codeRef.current = (event.currentTarget as HTMLInputElement).value;
        setCode(codeRef.current);
        setCodeDraft(null);
      }),
  );

  const [commentCaret] = useState(() => (element: HTMLTextAreaElement | null) => {
    if (element) {
      const text = element.value;
      element.value = "";
      element.value = text;
    }
  });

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
    <section aria-label="Booking" className={className} style={style} {...attributes}>
      <input
        type="text"
        aria-label="Note"
        value={note}
        onInput={(event) => {
          noteRef.current = event.currentTarget.value;
          setNote(noteRef.current);
        }}
      />
      <input
        type="text"
        aria-label="Voucher"
        value={voucher}
        onInput={(event) => {
          voucherRef.current = event.currentTarget.value;
          setVoucher(voucherRef.current);
          refuseVoucher();
        }}
      />
      <textarea
        aria-label="Comment"
        value={comment}
        onInput={(event) => {
          commentRef.current = event.currentTarget.value;
          setComment(commentRef.current);
        }}
        ref={commentCaret}
      />
      <input type="text" aria-label="Code" {...codeField} ref={codeListeners} />
      <select
        aria-label="Seat"
        value={seat}
        onChange={(event) => {
          seatRef.current = event.target.value;
          setSeat(seatRef.current);
        }}
      >
        <option value="aisle">Aisle</option>
        <option value="window">Window</option>
      </select>
      <input
        type="checkbox"
        value="tea"
        aria-label="Tea"
        checked={extras.includes("tea")}
        onChange={(event) => {
          extrasRef.current = toggle(extrasRef.current, "tea", event.target.checked);
          setExtras(extrasRef.current);
        }}
      />
      <input
        type="checkbox"
        value="cake"
        aria-label="Cake"
        checked={extras.includes("cake")}
        onChange={(event) => {
          extrasRef.current = toggle(extrasRef.current, "cake", event.target.checked);
          setExtras(extrasRef.current);
        }}
      />
      <input type="number" aria-label="Floor" {...floorField} />
      <input type="text" aria-label="Tag" {...tagField} />
      <output>
        [{note}] [{voucher}] [{comment}] [{code}] [{seat}] [{extras.join()}]
      </output>
    </section>
  );
}

/** The array with `value` added when `checked`, and without it otherwise. */
function toggle<T>(values: T[], value: T, checked: boolean): T[] {
  const index = values.indexOf(value);
  if (checked && index === -1) return [...values, value];
  if (!checked && index !== -1) return values.filter((_, at) => at !== index);
  return values;
}
