import { useModelText } from "./_unframework/useModelText";
import { useRefusal } from "./useRefusal";
import { type ComponentPropsWithRef, useEffect, useEffectEvent, useRef, useState } from "react";

export type SignupAttributes = Omit<ComponentPropsWithRef<"section">, "children">;

export default function Signup({ className, style, ...attributes }: SignupAttributes) {
  const [promo, setPromo] = useState("");
  const promoRef = useRef(promo);
  const [alias, setAlias] = useState("");
  const aliasRef = useRef(alias);
  const [street, setStreet] = useState("");
  const streetRef = useRef(street);
  const [city, setCity] = useState("");
  const [topics, setTopics] = useState<string[]>(["news"]);
  const topicsRef = useRef(topics);

  const { refusals } = useRefusal(
    () => promo,
    (typed) => {
      if (typed !== "SPRING") {
        promoRef.current = "";
        setPromo(promoRef.current);
      }
    },
  );

  const [refuseAlias] = useState(() => () => {
    aliasRef.current = "";
    setAlias(aliasRef.current);
  });

  const onMount = useEffectEvent(() => {
    document.addEventListener("input", refuseAlias);
  });
  useEffect(() => {
    onMount();
  }, []);

  const onUnmount = useEffectEvent(() => {
    document.removeEventListener("input", refuseAlias);
  });
  useEffect(() => () => onUnmount(), []);

  const streetField = useModelText(
    street,
    (value) => {
      streetRef.current = value;
      setStreet(streetRef.current);
    },
    { lazy: true },
  );

  return (
    <section aria-label="Signup" className={className} style={style} {...attributes}>
      <input
        type="text"
        aria-label="Promo"
        value={promo}
        onChange={(event) => {
          promoRef.current = event.target.value;
          setPromo(promoRef.current);
        }}
      />
      <input
        type="text"
        aria-label="Alias"
        value={alias}
        onChange={(event) => {
          aliasRef.current = event.target.value;
          setAlias(aliasRef.current);
        }}
      />
      <input type="text" aria-label="Street" {...streetField} />
      <input
        type="text"
        aria-label="City"
        value={city}
        onChange={(event) => setCity(event.target.value)}
        onFocus={() => {
          streetRef.current = "";
          setStreet(streetRef.current);
        }}
      />
      <select
        multiple
        aria-label="Topics"
        value={topics}
        onChange={(event) => {
          topicsRef.current = Array.from(event.target.selectedOptions, (option) => option.value);
          setTopics(topicsRef.current);
        }}
        onClick={() => {
          topicsRef.current = ["news"];
          setTopics(topicsRef.current);
        }}
      >
        <option value="news">News</option>
        <option value="offers">Offers</option>
      </select>
      <output>
        [{promo}] [{alias}] [{street}] [{city}] [{topics.join(", ")}]
      </output>
      <p>Refusals: {refusals}</p>
    </section>
  );
}
