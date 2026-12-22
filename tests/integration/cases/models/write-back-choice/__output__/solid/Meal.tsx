import GuestField from "./GuestField";
import { selectOptions } from "./_unframework/selectOptions";
import { type ComponentProps, type JSX, createSignal } from "solid-js";

export default function Meal(
  props: Omit<ComponentProps<"section">, "style"> & { style?: JSX.CSSProperties },
) {
  const [guest, setGuest] = createSignal("");
  const [terms, setTerms] = createSignal(false);
  const [dish, setDish] = createSignal("soup");
  const [seat, setSeat] = createSignal("aisle");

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
        checked={terms()}
        onChange={(event) => {
          setTerms(event.currentTarget.checked);
          setTerms(false);
        }}
      />
      <input
        type="radio"
        name="dish"
        value="soup"
        aria-label="Soup"
        checked={dish() === "soup"}
        onChange={() => setDish("soup")}
      />
      <input
        type="radio"
        name="dish"
        value="salad"
        aria-label="Salad"
        checked={dish() === "salad"}
        onChange={() => {
          setDish("salad");
          setDish("soup");
        }}
      />
      <select
        aria-label="Seat"
        onChange={(event) => {
          setSeat(event.currentTarget.value);
          setSeat("aisle");
        }}
        ref={(select) => selectOptions(select, seat)}
      >
        <option value="aisle" selected={seat() === "aisle"}>
          Aisle
        </option>
        <option value="window" selected={seat() === "window"}>
          Window
        </option>
      </select>
      <output>
        [{guest()}] [{String(terms())}] [{dish()}] [{seat()}]
      </output>
    </section>
  );
}
