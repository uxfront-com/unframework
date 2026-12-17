import GuestField from "./GuestField";
import { listen } from "./_unframework/listen";
import { type ComponentPropsWithRef, useRef, useState } from "react";

export type MealAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Meal({ className, style, ...attributes }: MealAttributes) {
  const [guest, setGuest] = useState("");
  const guestRef = useRef(guest);
  const [terms, setTerms] = useState(false);
  const termsRef = useRef(terms);
  const [dish, setDish] = useState("soup");
  const dishRef = useRef(dish);
  const [seat, setSeat] = useState("aisle");
  const seatRef = useRef(seat);

  const [termsListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", () => {
        termsRef.current = false;
        setTerms(termsRef.current);
      }),
  );

  const [dishListeners] = useState(
    () => (element: Element | null) =>
      listen(element, "change", () => {
        dishRef.current = "soup";
        setDish(dishRef.current);
      }),
  );

  return (
    <section aria-label="Meal" className={className} style={style} {...attributes}>
      <GuestField
        name={guest}
        onNameChange={(value) => {
          guestRef.current = value;
          setGuest(guestRef.current);
        }}
        onInput={() => {
          guestRef.current = "";
          setGuest(guestRef.current);
        }}
      />
      <input
        type="checkbox"
        aria-label="Terms"
        checked={terms}
        onChange={(event) => {
          termsRef.current = event.target.checked;
          setTerms(termsRef.current);
        }}
        ref={termsListeners}
      />
      <input
        type="radio"
        name="dish"
        value="soup"
        aria-label="Soup"
        checked={dish === "soup"}
        onChange={() => {
          dishRef.current = "soup";
          setDish(dishRef.current);
        }}
      />
      <input
        type="radio"
        name="dish"
        value="salad"
        aria-label="Salad"
        checked={dish === "salad"}
        onChange={() => {
          dishRef.current = "salad";
          setDish(dishRef.current);
        }}
        ref={dishListeners}
      />
      <select
        aria-label="Seat"
        value={seat}
        onChange={(event) => {
          seatRef.current = event.target.value;
          setSeat(seatRef.current);
          seatRef.current = "aisle";
          setSeat(seatRef.current);
        }}
      >
        <option value="aisle">Aisle</option>
        <option value="window">Window</option>
      </select>
      <output>
        [{guest}] [{String(terms)}] [{dish}] [{seat}]
      </output>
    </section>
  );
}
