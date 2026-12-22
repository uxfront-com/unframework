import { createState } from "./_unframework/createState";
import { modelText } from "./_unframework/modelText";
import { useRefusal } from "./useRefusal";
import type { ComponentProps, JSX } from "@solidjs/web";
import { onSettled, untrack } from "solid-js";

export default function Signup(
  props: Omit<ComponentProps<"section">, "class" | "style"> & {
    class?: string;
    style?: JSX.CSSProperties;
  },
) {
  const [promo, setPromo] = createState("");
  const [alias, setAlias] = createState("");
  const [street, setStreet] = createState("");
  const [city, setCity] = createState("");
  const [topics, setTopics] = createState<string[]>(["news"]);
  const { refusals } = useRefusal(
    () => promo(),
    (typed) => {
      if (typed !== "SPRING") {
        setPromo("");
      }
    },
  );

  function refuseAlias() {
    setAlias("");
  }

  onSettled(() => {
    document.addEventListener("input", refuseAlias);
  });

  onSettled(() => () => {
    document.removeEventListener("input", refuseAlias);
  });

  return (
    <section aria-label="Signup" {...props}>
      <input
        type="text"
        aria-label="Promo"
        value={promo()}
        onInput={(event) => setPromo(event.currentTarget.value)}
      />
      <input
        type="text"
        aria-label="Alias"
        value={alias()}
        onInput={(event) => setAlias(event.currentTarget.value)}
      />
      <input
        type="text"
        aria-label="Street"
        value={/* @static */ untrack(street)}
        ref={modelText(street, setStreet, { lazy: true })}
      />
      <input
        type="text"
        aria-label="City"
        value={city()}
        onInput={(event) => setCity(event.currentTarget.value)}
        onFocus={() => {
          setStreet("");
        }}
      />
      <select
        multiple
        aria-label="Topics"
        onChange={(event) => setTopics(selectedValues(event.currentTarget))}
        onClick={() => {
          setTopics(["news"]);
        }}
      >
        <option value="news" selected={topics().includes("news")}>
          News
        </option>
        <option value="offers" selected={topics().includes("offers")}>
          Offers
        </option>
      </select>
      <output>
        [{promo()}] [{alias()}] [{street()}] [{city()}] [{topics().join(", ")}]
      </output>
      <p>Refusals: {refusals()}</p>
    </section>
  );
}

/** The values of a `<select multiple>`'s selected options, in their order. */
function selectedValues(select: HTMLSelectElement): string[] {
  return Array.from(select.selectedOptions, (option) => option.value);
}
