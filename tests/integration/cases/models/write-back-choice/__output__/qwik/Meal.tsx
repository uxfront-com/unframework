import GuestField from "./GuestField";
import { passModel } from "./_unframework/passModel";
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
  const guest = useSignal("");
  const terms = useSignal(false);
  const dish = useSignal("soup");
  const seat = useSignal("aisle");

  const guestWritten = useSignal<{ value: typeof guest.value }>();
  const termsControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(termsControl.value, track(terms));
  });
  const dishControl = useSignal<HTMLInputElement>();
  useTask$(({ track }) => {
    showModel(dishControl.value, track(dish));
  });
  const seatControl = useSignal<HTMLSelectElement>();
  useTask$(({ track }) => {
    showModel(seatControl.value, track(seat));
  });

  const currentTerms = terms.value;
  const currentDish = dish.value;
  const currentSeat = seat.value;

  return (
    <section aria-label="Meal" class={className} style={style} {...attributes}>
      <GuestField
        name={guestWritten.value ? guestWritten.value.value : guest.value}
        onNameChange$={(value) => {
          passModel(guestWritten, value);
          guest.value = value;
        }}
        onInput$={() => {
          guest.value = "";
        }}
      />
      <input
        type="checkbox"
        aria-label="Terms"
        checked={currentTerms}
        onChange$={[
          $((_, element) => {
            termsControl.value = element;
            return (terms.value = element.checked);
          }),
          $(() => {
            terms.value = false;
          }),
        ]}
      />
      <input
        type="radio"
        name="dish"
        value="soup"
        aria-label="Soup"
        checked={currentDish === "soup"}
        onChange$={(_, element) => {
          dishControl.value = element;
          return (dish.value = "soup");
        }}
      />
      <input
        type="radio"
        name="dish"
        value="salad"
        aria-label="Salad"
        checked={currentDish === "salad"}
        onChange$={[
          $((_, element) => {
            dishControl.value = element;
            return (dish.value = "salad");
          }),
          $(() => {
            dish.value = "soup";
          }),
        ]}
      />
      <select
        aria-label="Seat"
        onChange$={[
          $((_, element) => {
            seatControl.value = element;
            return (seat.value = element.value);
          }),
          $(() => {
            seat.value = "aisle";
          }),
        ]}
      >
        <option selected={currentSeat === "aisle"} value="aisle">
          Aisle
        </option>
        <option selected={currentSeat === "window"} value="window">
          Window
        </option>
      </select>
      <output>
        [{guest.value}] [{String(terms.value)}] [{dish.value}] [{seat.value}]
      </output>
    </section>
  );
});
