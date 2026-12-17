import Frame from "./Frame";
import PhoneField from "./PhoneField";
import { modelText } from "./_unframework/modelText";
import { selectOptions } from "./_unframework/selectOptions";
import { type ComponentProps, type JSX, createSignal, untrack } from "solid-js";

export default function Order(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [note, setNote] = createSignal("");
  const [remark, setRemark] = createSignal("");
  const [gift, setGift] = createSignal(false);
  const [size, setSize] = createSignal("small");
  const [floor, setFloor] = createSignal<number | string>("");
  const [tag, setTag] = createSignal("");
  const [phone, setPhone] = createSignal("");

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
          value={note()}
          onInput={(event) => setNote(event.currentTarget.value)}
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
          value={remark()}
          onInput={(event) => setRemark(event.currentTarget.value)}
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
          checked={gift()}
          onChange={(event) => setGift(event.currentTarget.checked)}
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
          ref={(select) => selectOptions(select, size)}
        >
          <option value="small" selected={size() === "small"}>
            Small
          </option>
          <option value="large" selected={size() === "large"}>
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
          value={untrack(floor)}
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
          value={untrack(tag)}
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
