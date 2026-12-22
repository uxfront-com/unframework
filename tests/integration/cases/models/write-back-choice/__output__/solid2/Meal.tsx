import GuestField from "./GuestField";
import { createState } from "./_unframework/createState";
import { modelChecked } from "./_unframework/modelChecked";
import { selectOptions } from "./_unframework/selectOptions";
import type { ComponentProps, JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export default function Meal(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [guest, setGuest] = createState("");
  const [terms, setTerms] = createState(false);
  const [dish, setDish] = createState("soup");
  const [seat, setSeat] = createState("aisle");

  return (
    <section aria-label="Meal" {...props}>
      <GuestField
        name={guest()}
        onNameChange={setGuest}
        onInput={() => {
          setGuest("");
        }}
      />
      <input
        type="checkbox"
        aria-label="Terms"
        checked={/* @static */ untrack(terms)}
        onChange={(event) => {
          setTerms(event.currentTarget.checked);
          setTerms(false);
        }}
        ref={modelChecked(terms)}
      />
      <input
        type="radio"
        name="dish"
        value="soup"
        aria-label="Soup"
        checked={/* @static */ untrack(() => dish() === "soup")}
        onChange={() => setDish("soup")}
        ref={modelChecked(() => dish() === "soup")}
      />
      <input
        type="radio"
        name="dish"
        value="salad"
        aria-label="Salad"
        checked={/* @static */ untrack(() => dish() === "salad")}
        onChange={() => {
          setDish("salad");
          setDish("soup");
        }}
        ref={modelChecked(() => dish() === "salad")}
      />
      <select
        aria-label="Seat"
        onChange={(event) => {
          setSeat(event.currentTarget.value);
          setSeat("aisle");
        }}
        ref={selectOptions(seat)}
      >
        <option value="aisle" selected={/* @static */ untrack(() => seat() === "aisle")}>
          Aisle
        </option>
        <option value="window" selected={/* @static */ untrack(() => seat() === "window")}>
          Window
        </option>
      </select>
      <output>
        [{guest()}] [{String(terms())}] [{dish()}] [{seat()}]
      </output>
    </section>
  );
}
