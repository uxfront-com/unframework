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
  const note = useSignal("");
  const voucher = useSignal("");
  const comment = useSignal("");
  const code = useSignal("");
  const seat = useSignal("aisle");
  const extras = useSignal<string[]>(["tea"]);
  const floor = useSignal<number | string>("");
  const tag = useSignal("");

  const previousNote = useSignal(() => note.value);
  useTask$(
    ({ track }) => {
      const value = track(note);
      if (Object.is(value, previousNote.value)) return;
      previousNote.value = value;
      note.value = "";
    },
    { deferUpdates: false },
  );

  const previousComment = useSignal(() => comment.value);
  useTask$(
    ({ track }) => {
      const value = track(comment);
      if (Object.is(value, previousComment.value)) return;
      previousComment.value = value;
      comment.value = "";
    },
    { deferUpdates: false },
  );

  const previousCode = useSignal(() => code.value);
  useTask$(
    ({ track }) => {
      const value = track(code);
      if (Object.is(value, previousCode.value)) return;
      previousCode.value = value;
      code.value = "";
    },
    { deferUpdates: false },
  );

  const previousSeat = useSignal(() => seat.value);
  useTask$(
    ({ track }) => {
      const value = track(seat);
      if (Object.is(value, previousSeat.value)) return;
      previousSeat.value = value;
      seat.value = "aisle";
    },
    { deferUpdates: false },
  );

  const previousExtras = useSignal(() => extras.value);
  useTask$(
    ({ track }) => {
      const value = track(extras);
      if (Object.is(value, previousExtras.value)) return;
      previousExtras.value = value;
      if (extras.value.length !== 1) {
        extras.value = ["tea"];
      }
    },
    { deferUpdates: false },
  );

  const previousFloor = useSignal(() => floor.value);
  useTask$(
    ({ track }) => {
      const value = track(floor);
      if (Object.is(value, previousFloor.value)) return;
      previousFloor.value = value;
      if (Number(floor.value) > 10) {
        floor.value = 10;
      }
    },
    { deferUpdates: false },
  );

  const previousTag = useSignal(() => tag.value);
  useTask$(
    ({ track }) => {
      const value = track(tag);
      if (Object.is(value, previousTag.value)) return;
      previousTag.value = value;
      if (tag.value === "none") {
        tag.value = "";
      }
    },
    { deferUpdates: false },
  );

  const refuseVoucher = $(async () => {
    await Promise.resolve();
    voucher.value = "";
  });

  const noteControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(noteControl.value, track(note));
  });
  const voucherControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(voucherControl.value, track(voucher));
  });
  const commentControl = useSignal<HTMLTextAreaElement>();
  useTask$(({ track }) => {
    showModel(commentControl.value, track(comment));
  });
  const codeControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(codeControl.value, track(code), { lazy: true });
  });
  const seatControl = useSignal<HTMLSelectElement>();
  useTask$(({ track }) => {
    showModel(seatControl.value, track(seat));
  });
  const extrasControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(extrasControl.value, track(extras));
  });
  const floorControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(floorControl.value, track(floor), { number: true });
  });
  const tagControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(tagControl.value, track(tag), { trim: true });
  });

  const currentNote = note.value;
  const currentVoucher = voucher.value;
  const currentComment = comment.value;
  const currentCode = code.value;
  const codeInput = useSignal<HTMLInputElement>();
  const currentSeat = seat.value;
  const currentExtras = extras.value;
  const currentFloor = floor.value;
  const floorInput = useSignal<HTMLInputElement>();
  const currentTag = tag.value;
  const tagInput = useSignal<HTMLInputElement>();

  return (
    <section aria-label="Booking" class={className} style={style} {...attributes}>
      <input
        type="text"
        aria-label="Note"
        value={currentNote}
        onInput$={(_, element) => {
          noteControl.value = element;
          return (note.value = element.value);
        }}
      />
      <input
        type="text"
        aria-label="Voucher"
        value={currentVoucher}
        onInput$={[
          $((_, element) => {
            voucherControl.value = element;
            return (voucher.value = element.value);
          }),
          refuseVoucher,
        ]}
      />
      <textarea
        aria-label="Comment"
        value={currentComment}
        onInput$={(_, element) => {
          commentControl.value = element;
          return (comment.value = element.value);
        }}
      />
      <input
        type="text"
        aria-label="Code"
        ref={codeInput}
        value={modelText.shown(codeInput.value, currentCode, { lazy: true })}
        onChange$={(_, element) => {
          codeControl.value = element;
          return (code.value = modelText.read(element, { lazy: true }));
        }}
      />
      <select
        aria-label="Seat"
        onChange$={(_, element) => {
          seatControl.value = element;
          return (seat.value = element.value);
        }}
      >
        <option selected={currentSeat === "aisle"} value="aisle">
          Aisle
        </option>
        <option selected={currentSeat === "window"} value="window">
          Window
        </option>
      </select>
      <input
        type="checkbox"
        value="tea"
        aria-label="Tea"
        checked={currentExtras.includes("tea")}
        onChange$={(_, element) => {
          extrasControl.value = element;
          return (extras.value = toggle(extras.value, "tea", element.checked));
        }}
      />
      <input
        type="checkbox"
        value="cake"
        aria-label="Cake"
        checked={currentExtras.includes("cake")}
        onChange$={(_, element) => {
          extrasControl.value = element;
          return (extras.value = toggle(extras.value, "cake", element.checked));
        }}
      />
      <input
        type="number"
        aria-label="Floor"
        ref={floorInput}
        value={modelText.shown(floorInput.value, currentFloor, { number: true })}
        onInput$={(_, element) => {
          floorControl.value = element;
          return (floor.value = modelText.read(element, { number: true }));
        }}
      />
      <input
        type="text"
        aria-label="Tag"
        ref={tagInput}
        value={modelText.shown(tagInput.value, currentTag, { trim: true })}
        onInput$={(_, element) => {
          tagControl.value = element;
          return (tag.value = modelText.read(element, { trim: true }));
        }}
      />
      <output>
        [{note.value}] [{voucher.value}] [{comment.value}] [{code.value}] [{seat.value}] [
        {extras.value.join()}]
      </output>
    </section>
  );
});

/** The values with `value` added or removed, as Vue's `vModelCheckbox` writes a checkbox group. */
function toggle<T>(values: readonly T[], value: T, checked: boolean): T[] {
  if (!checked) return values.filter((each) => each !== value);
  return values.includes(value) ? [...values] : [...values, value];
}
