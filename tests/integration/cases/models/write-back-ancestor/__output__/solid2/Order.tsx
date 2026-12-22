import Frame from "./Frame";
import PhoneField from "./PhoneField";
import { createState } from "./_unframework/createState";
import { modelChecked } from "./_unframework/modelChecked";
import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Order(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [note, setNote] = createState("");
  const [remark, setRemark] = createState("");
  const [gift, setGift] = createState(false);
  const [size, setSize] = createState("small");
  const [floor, setFloor] = createState<number | string>("");
  const [tag, setTag] = createState("");
  const [phone, setPhone] = createState("");

  return (
    <section aria-label="Order" {...props}>
      <div
        onInput={() => {
          setNote("");
        }}
      >
        <input
          type="text"
          aria-label="Note"
          value={/* @static */ untrack(note)}
          ref={modelText(note, setNote, {})}
        />
      </div>
      <Frame
        onEdited={() => {
          setRemark("");
        }}
      >
        <input
          type="text"
          aria-label="Remark"
          value={/* @static */ untrack(remark)}
          ref={modelText(remark, setRemark, {})}
        />
      </Frame>
      <div
        onChange={() => {
          setGift(false);
        }}
      >
        <input
          type="checkbox"
          aria-label="Gift"
          checked={/* @static */ untrack(gift)}
          onChange={(event) => setGift(event.currentTarget.checked)}
          ref={modelChecked(gift)}
        />
      </div>
      <div
        onChange={() => {
          setSize("small");
        }}
      >
        <select
          aria-label="Size"
          onChange={(event) => setSize(event.currentTarget.value)}
          ref={selectOptions(size)}
        >
          <option value="small" selected={/* @static */ untrack(() => size() === "small")}>
            Small
          </option>
          <option value="large" selected={/* @static */ untrack(() => size() === "large")}>
            Large
          </option>
        </select>
      </div>
      <div
        onInput={() => {
          if (Number(floor()) > 10) {
            setFloor(10);
          }
        }}
      >
        <input
          type="number"
          aria-label="Floor"
          value={/* @static */ untrack(floor)}
          ref={modelText(floor, setFloor, { number: true })}
        />
      </div>
      <div
        onInput={() => {
          if (tag() === "none") {
            setTag("");
          }
        }}
      >
        <input
          type="text"
          aria-label="Tag"
          value={/* @static */ untrack(tag)}
          ref={modelText(tag, setTag, { trim: true })}
        />
      </div>
      <div
        onInput={() => {
          setPhone("");
        }}
      >
        <PhoneField number={phone()} onNumberChange={setPhone} />
      </div>
      <output>
        [{note()}] [{remark()}] [{String(gift())}] [{size()}] [{phone()}]
      </output>
    </section>
  );
}
