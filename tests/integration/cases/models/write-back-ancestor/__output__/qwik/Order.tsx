import Frame from "./Frame";
import PhoneField from "./PhoneField";
import { modelText } from "./_unframework/modelText";
import { passModel } from "./_unframework/passModel";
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
  Omit<PropsOf<"section">, "class" | "style"> & { class?: ClassList; style?: CSSProperties }
>(({ class: className, style, ...attributes }) => {
  const note = useSignal("");
  const remark = useSignal("");
  const gift = useSignal(false);
  const size = useSignal("small");
  const floor = useSignal<number | string>("");
  const tag = useSignal("");
  const phone = useSignal("");

  const noteControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(noteControl.value, track(note));
  });
  const remarkControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(remarkControl.value, track(remark));
  });
  const giftControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(giftControl.value, track(gift));
  });
  const sizeControl = useSignal<HTMLSelectElement>();
  useTask$(({ track }) => {
    showModel(sizeControl.value, track(size));
  });
  const floorControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(floorControl.value, track(floor), { number: true });
  });
  const tagControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(tagControl.value, track(tag), { trim: true });
  });
  const phoneWritten = useSignal<{ value: typeof phone.value }>();

  const currentNote = note.value;
  const currentRemark = remark.value;
  const currentGift = gift.value;
  const currentSize = size.value;
  const currentFloor = floor.value;
  const floorInput = useSignal<HTMLInputElement>();
  const currentTag = tag.value;
  const tagInput = useSignal<HTMLInputElement>();

  return (
    <section aria-label="Order" class={className} style={style} {...attributes}>
      <div
        onInput$={() => {
          note.value = "";
        }}
      >
        <input
          type="text"
          aria-label="Note"
          value={currentNote}
          onInput$={(_, element) => {
            noteControl.value = element;
            return (note.value = element.value);
          }}
        />
      </div>
      <Frame
        onEdited$={() => {
          remark.value = "";
        }}
      >
        <input
          type="text"
          aria-label="Remark"
          value={currentRemark}
          onInput$={(_, element) => {
            remarkControl.value = element;
            return (remark.value = element.value);
          }}
        />
      </Frame>
      <div
        onChange$={() => {
          gift.value = false;
        }}
      >
        <input
          type="checkbox"
          aria-label="Gift"
          checked={currentGift}
          onChange$={(_, element) => {
            giftControl.value = element;
            return (gift.value = element.checked);
          }}
        />
      </div>
      <div
        onChange$={() => {
          size.value = "small";
        }}
      >
        <select
          aria-label="Size"
          onChange$={(_, element) => {
            sizeControl.value = element;
            return (size.value = element.value);
          }}
        >
          <option selected={currentSize === "small"} value="small">
            Small
          </option>
          <option selected={currentSize === "large"} value="large">
            Large
          </option>
        </select>
      </div>
      <div
        onInput$={() => {
          if (Number(floor.value) > 10) {
            floor.value = 10;
          }
        }}
      >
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
      </div>
      <div
        onInput$={() => {
          if (tag.value === "none") {
            tag.value = "";
          }
        }}
      >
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
      </div>
      <div
        onInput$={() => {
          phone.value = "";
        }}
      >
        <PhoneField
          number={phoneWritten.value ? phoneWritten.value.value : phone.value}
          onNumberChange$={(value) => {
            passModel(phoneWritten, value);
            phone.value = value;
          }}
        />
      </div>
      <output>
        [{note.value}] [{remark.value}] [{String(gift.value)}] [{size.value}] [{phone.value}]
      </output>
    </section>
  );
});
